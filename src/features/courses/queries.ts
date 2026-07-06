import "server-only";

import { unstable_cache } from "next/cache";
import { eq, and, desc, asc, sql, inArray } from "drizzle-orm";
import { db } from "@/server/db";
import { courses, courseSections, enrollments } from "@/server/db/schema/courses";
import { activities, activityCompletion } from "@/server/db/schema/lessons";
import { assignments, submissions } from "@/server/db/schema/assignments";
import { quizzes, quizAttempts } from "@/server/db/schema/quizzes";
import { COURSES_TAG, userCoursesTag } from "@/features/learning-cache";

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
        startDate: courses.startDate,
        endDate: courses.endDate,
        createdBy: courses.createdBy,
        createdAt: courses.createdAt,
        updatedAt: courses.updatedAt,
        enrollmentRole: enrollments.role,
      })
      .from(enrollments)
      .innerJoin(courses, eq(enrollments.courseId, courses.id))
      .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "active")))
      .all(),
    db
      .select({ courseId: enrollments.courseId, count: sql<number>`count(${activities.id})` })
      .from(enrollments)
      .innerJoin(courseSections, eq(enrollments.courseId, courseSections.courseId))
      .innerJoin(activities, eq(activities.sectionId, courseSections.id))
      .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "active")))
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
      .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "active")))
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
      .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "active")))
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
      .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "active")))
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

  return courseRows.map((course) => {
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
  return db.select().from(courses).orderBy(desc(courses.createdAt)).all();
}

/** Single course with sections and activities */
export async function getCourseWithSections(courseId: string, userId?: string) {
  const course = await db.select().from(courses).where(eq(courses.id, courseId)).get();
  if (!course) return null;

  const sections = await db
    .select()
    .from(courseSections)
    .where(eq(courseSections.courseId, courseId))
    .orderBy(asc(courseSections.sortOrder))
    .all();

  const sectionIds = sections.map((section) => section.id);
  const acts = sectionIds.length > 0
    ? await db.select().from(activities).where(inArray(activities.sectionId, sectionIds)).orderBy(asc(activities.sortOrder)).all()
    : [];
  const completions = userId && acts.length > 0
    ? await db.select({ activityId: activityCompletion.activityId }).from(activityCompletion).where(and(inArray(activityCompletion.activityId, acts.map((act) => act.id)), eq(activityCompletion.userId, userId))).all()
    : [];
  const completedIds = new Set(completions.map((completion) => completion.activityId));
  if (userId && acts.length > 0) {
    const submittedAssignments = await db
      .select({ activityId: assignments.activityId })
      .from(assignments)
      .innerJoin(submissions, and(
        eq(submissions.assignmentId, assignments.id),
        eq(submissions.userId, userId),
        inArray(submissions.status, ["submitted", "graded"])
      ))
      .where(inArray(assignments.activityId, acts.map((act) => act.id)))
      .all();
    for (const submission of submittedAssignments) completedIds.add(submission.activityId);

    const submittedQuizzes = await db
      .select({ activityId: quizzes.activityId })
      .from(quizzes)
      .innerJoin(quizAttempts, and(
        eq(quizAttempts.quizId, quizzes.id),
        eq(quizAttempts.userId, userId),
        eq(quizAttempts.status, "submitted")
      ))
      .where(inArray(quizzes.activityId, acts.map((act) => act.id)))
      .all();
    for (const quiz of submittedQuizzes) {
      if (quiz.activityId) completedIds.add(quiz.activityId);
    }
  }
  const actsBySection = new Map<string, typeof acts>();
  for (const act of acts) {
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
      completedCount,
      totalCount: actsWithCompletion.length,
    };
  });

  return { ...course, sections: sectionsWithActivities };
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
