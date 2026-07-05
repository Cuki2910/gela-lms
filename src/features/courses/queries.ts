import "server-only";

import { eq, and, desc, asc, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { courses, courseSections, enrollments } from "@/server/db/schema/courses";
import { activities, activityCompletion } from "@/server/db/schema/lessons";

/** Courses the user is enrolled in, with progress stats */
export async function getEnrolledCourses(userId: string) {
  const enrolled = await db
    .select({
      courseId: enrollments.courseId,
      role: enrollments.role,
    })
    .from(enrollments)
    .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "active")))
    .all();

  const results = await Promise.all(enrolled.map(async (e) => {
    const course = await db.select().from(courses).where(eq(courses.id, e.courseId)).get();
    if (!course) return null;

    // Count activities & completions for this course
    const totalActivitiesRow = await db
      .select({ count: sql<number>`count(*)` })
      .from(activities)
      .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
      .where(eq(courseSections.courseId, course.id))
      .get();
    const totalActivities = totalActivitiesRow?.count ?? 0;

    const completedActivitiesRow = await db
      .select({ count: sql<number>`count(*)` })
      .from(activityCompletion)
      .innerJoin(activities, eq(activityCompletion.activityId, activities.id))
      .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
      .where(and(eq(courseSections.courseId, course.id), eq(activityCompletion.userId, userId)))
      .get();
    const completedActivities = completedActivitiesRow?.count ?? 0;

    return {
      ...course,
      enrollmentRole: e.role,
      totalActivities,
      completedActivities,
      progress: totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0,
    };
  }));

  return results.filter((r): r is NonNullable<typeof r> => r !== null);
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

  const sectionsWithActivities = await Promise.all(sections.map(async (section) => {
    const acts = await db
      .select()
      .from(activities)
      .where(eq(activities.sectionId, section.id))
      .orderBy(asc(activities.sortOrder))
      .all();

    const actsWithCompletion = await Promise.all(acts.map(async (act) => {
      let completed = false;
      if (userId) {
        const completion = await db
          .select()
          .from(activityCompletion)
          .where(and(eq(activityCompletion.activityId, act.id), eq(activityCompletion.userId, userId)))
          .get();
        completed = !!completion;
      }
      return { ...act, completed };
    }));

    const completedCount = actsWithCompletion.filter((a) => a.completed).length;

    return {
      ...section,
      activities: actsWithCompletion,
      completedCount,
      totalCount: actsWithCompletion.length,
    };
  }));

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
