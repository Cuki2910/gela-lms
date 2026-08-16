import "server-only";

import { unstable_cache } from "next/cache";
import { eq, and, desc, asc, sql, inArray } from "drizzle-orm";
import { db } from "@/server/db";
import { courseGroupMembers, courses, courseSections, enrollments } from "@/server/db/schema/courses";
import { users } from "@/server/db/schema/users";
import { activities, activityCompletion } from "@/server/db/schema/lessons";
import { courseResources } from '@/server/db/schema/resources';
import { assignments, submissions } from "@/server/db/schema/assignments";
import { quizzes, quizAttempts } from "@/server/db/schema/quizzes";
import { COURSES_TAG, userCoursesTag } from "@/features/learning-cache";
import { activeEnrollmentCondition } from './enrollment-access';
import { requireCourseRole } from './access';
import { hasScopedCapability } from '@/server/auth/authorization';
import { getActivityAvailabilityProfile, isActivityAvailable } from './availability';
import { isPassingQuizScore } from '@/features/quizzes/completion';

/** Courses the user is enrolled in, with progress stats */
async function getEnrolledCoursesUncached(userId: string) {
  const [courseRows, totalRows, completedRows, submittedAssignmentRows, submittedQuizRows] = await Promise.all([
    db
      .select({
        id: courses.id,
        title: courses.title,
        description: courses.description,
        coverImageUrl: courses.coverImageUrl,
        visible: courses.visible,
        status: courses.status,
        startDate: courses.startDate,
        endDate: courses.endDate,
        createdBy: courses.createdBy,
        createdAt: courses.createdAt,
        updatedAt: courses.updatedAt,
        enrollmentRole: enrollments.role,
      })
      .from(enrollments)
      .innerJoin(courses, eq(enrollments.courseId, courses.id))
      .where(and(eq(enrollments.userId, userId), activeEnrollmentCondition()))
      .all(),
    db
      .select({ courseId: enrollments.courseId, count: sql<number>`count(${activities.id})` })
      .from(enrollments)
      .innerJoin(courseSections, eq(enrollments.courseId, courseSections.courseId))
      .innerJoin(activities, eq(activities.sectionId, courseSections.id))
      .where(and(eq(enrollments.userId, userId), activeEnrollmentCondition()))
      .groupBy(enrollments.courseId)
      .all(),
    db
      .select({ courseId: enrollments.courseId, activityId: activities.id })
      .from(enrollments)
      .innerJoin(courseSections, eq(enrollments.courseId, courseSections.courseId))
      .innerJoin(activities, eq(activities.sectionId, courseSections.id))
      .innerJoin(activityCompletion, and(
        eq(activityCompletion.activityId, activities.id),
        eq(activityCompletion.userId, userId)
      ))
      .where(and(eq(enrollments.userId, userId), activeEnrollmentCondition()))
      .all(),
    db
      .select({ courseId: enrollments.courseId, activityId: assignments.activityId })
      .from(enrollments)
      .innerJoin(courseSections, eq(enrollments.courseId, courseSections.courseId))
      .innerJoin(activities, eq(activities.sectionId, courseSections.id))
      .innerJoin(assignments, eq(assignments.activityId, activities.id))
      .innerJoin(submissions, and(
        eq(submissions.assignmentId, assignments.id),
        eq(submissions.userId, userId),
        inArray(submissions.status, ["submitted", "graded"])
      ))
      .where(and(eq(enrollments.userId, userId), activeEnrollmentCondition()))
      .all(),
    db
      .select({ courseId: enrollments.courseId, activityId: quizzes.activityId })
      .from(enrollments)
      .innerJoin(courseSections, eq(enrollments.courseId, courseSections.courseId))
      .innerJoin(activities, eq(activities.sectionId, courseSections.id))
      .innerJoin(quizzes, eq(quizzes.activityId, activities.id))
      .innerJoin(quizAttempts, and(
        eq(quizAttempts.quizId, quizzes.id),
        eq(quizAttempts.userId, userId),
        eq(quizAttempts.status, "submitted")
      ))
      .where(and(eq(enrollments.userId, userId), activeEnrollmentCondition()))
      .all(),
  ]);

  const totals = new Map(totalRows.map((r) => [r.courseId, r.count]));
  const completedByCourse = new Map<string, Set<string>>();
  for (const row of [...completedRows, ...submittedAssignmentRows, ...submittedQuizRows]) {
    if (!row.activityId) continue;
    const ids = completedByCourse.get(row.courseId) ?? new Set<string>();
    ids.add(row.activityId);
    completedByCourse.set(row.courseId, ids);
  }

  const now = new Date();
  return courseRows.filter((course) => course.enrollmentRole === 'teacher' || (
    course.status === 'published'
    && course.visible
    && (!course.startDate || course.startDate <= now)
    && (!course.endDate || course.endDate > now)
  )).map((course) => {
    const totalActivities = totals.get(course.id) ?? 0;
    const completedActivities = completedByCourse.get(course.id)?.size ?? 0;

    return {
      ...course,
      totalActivities,
      completedActivities,
      progress: totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0,
    };
  });
}

export async function getEnrolledCourses(userId: string) {
  return unstable_cache(
    () => getEnrolledCoursesUncached(userId),
    ["course-progress-v2", userId],
    { tags: [userCoursesTag(userId), COURSES_TAG], revalidate: 60 }
  )();
}

/** All courses (for teachers/admins) */
export async function getAllCourses() {
  const rows = await db.select().from(courses).orderBy(desc(courses.createdAt)).all();
  if (await hasScopedCapability('course.read')) return rows;
  const allowed = await Promise.all(rows.map(async (course) => course.campusId && await hasScopedCapability('course.read', 'organization', course.campusId)));
  return rows.filter((_, index) => allowed[index]);
}

/** Single course with sections and activities */
export async function getCourseWithSections(courseId: string, userId?: string) {
  const [course, enrollment, allSections] = await Promise.all([
    db.select().from(courses).where(eq(courses.id, courseId)).get(),
    userId
      ? db.select({ role: enrollments.role }).from(enrollments).where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId), activeEnrollmentCondition())).get()
      : Promise.resolve(null),
    db
      .select()
      .from(courseSections)
      .where(eq(courseSections.courseId, courseId))
      .orderBy(asc(courseSections.sortOrder))
      .all(),
  ]);
  if (!course) return null;

  const sections = enrollment?.role === 'student' ? allSections.filter((section) => section.visible) : allSections;

  const sectionIds = sections.map((section) => section.id);
  const [acts, resources, memberGroups] = await Promise.all([
    sectionIds.length > 0
      ? db.select().from(activities).where(inArray(activities.sectionId, sectionIds)).orderBy(asc(activities.sortOrder)).all()
      : Promise.resolve([]),
    sectionIds.length > 0
      ? db.select().from(courseResources).where(inArray(courseResources.sectionId, sectionIds)).orderBy(asc(courseResources.sortOrder)).all()
      : Promise.resolve([]),
    userId && course.groupMode === 'separate' && enrollment?.role === 'student'
      ? db.select({ groupId: courseGroupMembers.groupId }).from(courseGroupMembers).where(eq(courseGroupMembers.userId, userId)).all()
      : Promise.resolve([]),
  ]);
  const memberGroupIds = new Set(memberGroups.map((membership) => membership.groupId));
  const groupVisibleActs = enrollment?.role === 'student'
    ? acts.filter((activity) => activity.visible && (course.groupMode !== 'separate' || !activity.groupId || memberGroupIds.has(activity.groupId)))
    : acts;
  const availabilityProfile = userId && enrollment?.role === 'student' && groupVisibleActs.some((activity) => activity.profileField && activity.profileValue)
    ? await getActivityAvailabilityProfile(userId)
    : null;
  const visibleActs = enrollment?.role === 'student' && userId
    ? (await Promise.all(groupVisibleActs.map(async (activity) => ({ activity, available: await isActivityAvailable(activity, userId, new Date(), availabilityProfile) })))).filter((entry) => entry.available).map((entry) => entry.activity)
    : groupVisibleActs;
  const visibleActivityIds = visibleActs.map((act) => act.id);
  const [completions, submittedAssignments, submittedQuizzes] = userId && visibleActivityIds.length > 0
    ? await Promise.all([
      db.select({ activityId: activityCompletion.activityId }).from(activityCompletion).where(and(inArray(activityCompletion.activityId, visibleActivityIds), eq(activityCompletion.userId, userId))).all(),
      db
        .select({ activityId: assignments.activityId, completionMode: activities.completionMode })
        .from(assignments)
        .innerJoin(activities, eq(activities.id, assignments.activityId))
        .innerJoin(submissions, and(
          eq(submissions.assignmentId, assignments.id),
          eq(submissions.userId, userId),
          inArray(submissions.status, ["submitted", "graded"])
        ))
        .where(inArray(assignments.activityId, visibleActivityIds))
        .all(),
      db
        .select({ activityId: quizzes.activityId, score: quizAttempts.score, passingGrade: quizzes.passingGrade, completionMode: activities.completionMode, completionThreshold: activities.completionThreshold })
        .from(quizzes)
        .innerJoin(activities, eq(activities.id, quizzes.activityId))
        .innerJoin(quizAttempts, and(
          eq(quizAttempts.quizId, quizzes.id),
          eq(quizAttempts.userId, userId),
          eq(quizAttempts.status, "submitted")
        ))
        .where(inArray(quizzes.activityId, visibleActivityIds))
        .all(),
    ])
    : [[], [], []];
  const completedIds = new Set(completions.map((completion) => completion.activityId));
  for (const submission of submittedAssignments) {
    if (["automatic", "submission"].includes(submission.completionMode ?? "automatic")) {
      completedIds.add(submission.activityId);
    }
  }
  for (const quiz of submittedQuizzes) {
    if (quiz.activityId && ['automatic', 'passing_score'].includes(quiz.completionMode ?? 'automatic') && isPassingQuizScore(quiz.score, quiz.completionThreshold ?? quiz.passingGrade)) {
      completedIds.add(quiz.activityId);
    }
  }
  const actsBySection = new Map<string, typeof visibleActs>();
  for (const act of visibleActs) {
    actsBySection.set(act.sectionId, [...(actsBySection.get(act.sectionId) ?? []), act]);
  }

  const sectionsWithActivities = sections.map((section) => {
    const actsWithCompletion = (actsBySection.get(section.id) ?? []).map((act) => ({
      ...act,
      completed: completedIds.has(act.id),
    }));

    const completedCount = actsWithCompletion.filter((a) => a.completed).length;

    return {
      ...section,
      activities: actsWithCompletion,
      resources: resources.filter((resource) => resource.sectionId === section.id),
      completedCount,
      totalCount: actsWithCompletion.length,
    };
  });

  return { ...course, sections: sectionsWithActivities, viewerEnrollmentRole: enrollment?.role ?? null };
}

/** Check if user is enrolled in course */
export async function getEnrollment(userId: string, courseId: string) {
  return db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId)))
    .get();
}

/** Get course enrollees */
export async function getCourseEnrollees(courseId: string) {
  return db
    .select()
    .from(enrollments)
    .where(eq(enrollments.courseId, courseId))
    .all();
}

export async function getTeacherCourseRoster(viewerId: string, courseId: string) {
  await requireCourseRole(viewerId, courseId, ['teacher']);
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      studentCode: users.studentCode,
      status: users.status,
      enrollmentStatus: enrollments.status,
    })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.userId, users.id))
    .where(and(
      eq(enrollments.courseId, courseId),
      eq(enrollments.role, 'student'),
      activeEnrollmentCondition(),
    ))
    .orderBy(asc(users.name))
    .all();
}
