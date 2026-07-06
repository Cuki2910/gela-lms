import "server-only";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/server/db";
import { courses, courseSections, enrollments } from "@/server/db/schema/courses";
import { activities } from "@/server/db/schema/lessons";
import { users } from "@/server/db/schema/users";

export async function requireCourseRole(userId: string, courseId: string, allowedRoles: string[]) {
  const user = await db.select({ roleId: users.roleId }).from(users).where(eq(users.id, userId)).get();
  if (user?.roleId === "admin") return;

  const enrollment = await db.query.enrollments.findFirst({
    where: and(
      eq(enrollments.userId, userId),
      eq(enrollments.courseId, courseId),
      eq(enrollments.status, "active")
    ),
  });

  if (!enrollment || !allowedRoles.includes(enrollment.role)) redirect("/");
}

export async function requireCourseAccess(userId: string, courseId: string) {
  const user = await db.select({ roleId: users.roleId }).from(users).where(eq(users.id, userId)).get();
  if (user?.roleId === "admin") return;

  const enrollment = await db.query.enrollments.findFirst({
    where: and(
      eq(enrollments.userId, userId),
      eq(enrollments.courseId, courseId),
      eq(enrollments.status, "active")
    ),
  });

  if (!enrollment) redirect("/");
}

export async function getCourseIdForSection(sectionId: string) {
  const section = await db.query.courseSections.findFirst({
    where: eq(courseSections.id, sectionId),
  });
  return section?.courseId ?? null;
}

export async function getCourseIdForActivity(activityId: string) {
  const row = await db
    .select({ courseId: courseSections.courseId, visible: activities.visible })
    .from(activities)
    .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
    .where(eq(activities.id, activityId))
    .get();

  return row?.visible === false ? null : row?.courseId ?? null;
}

export async function getVisibleCourse(courseId: string) {
  return db.query.courses.findFirst({
    where: and(eq(courses.id, courseId), eq(courses.visible, true)),
  });
}
