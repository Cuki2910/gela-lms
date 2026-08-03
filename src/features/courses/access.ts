import "server-only";

import { and, eq, gt, isNull, lte, or } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/server/db";
import { courseGroupMembers, courses, courseSections, enrollments } from "@/server/db/schema/courses";
import { activities } from "@/server/db/schema/lessons";
import { hasCapability } from '@/server/auth/authorization';
import { activeEnrollmentCondition } from './enrollment-access';
import { isActivityAvailable } from './availability';

export async function requireCourseRole(userId: string, courseId: string, allowedRoles: string[], capability = 'course.write') {
  if (await hasCapability(capability, courseId)) return;

  const enrollment = await db.query.enrollments.findFirst({
    where: and(
      eq(enrollments.userId, userId),
      eq(enrollments.courseId, courseId),
      activeEnrollmentCondition()
    ),
  });

  if (!enrollment || !allowedRoles.includes(enrollment.role)) redirect("/");
}

export async function requireCourseAccess(userId: string, courseId: string) {
  if (await hasCapability('course.read', courseId)) return;

  const [course, enrollment] = await Promise.all([
    db.query.courses.findFirst({ where: eq(courses.id, courseId) }),
    db.query.enrollments.findFirst({
    where: and(
      eq(enrollments.userId, userId),
      eq(enrollments.courseId, courseId),
      activeEnrollmentCondition()
    ),
    }),
  ]);

  if (!enrollment) redirect("/");
  if (enrollment.role === 'teacher') return;
  const now = new Date();
  if (!course || course.status !== 'published' || !course.visible || course.archivedAt || (course.startDate && course.startDate > now) || (course.endDate && course.endDate <= now)) redirect('/');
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

export async function requireActivityAccess(userId: string, activityId: string) {
  const row = await db.select({ courseId: courseSections.courseId, groupId: activities.groupId, groupMode: courses.groupMode }).from(activities).innerJoin(courseSections, eq(activities.sectionId, courseSections.id)).innerJoin(courses, eq(courseSections.courseId, courses.id)).where(eq(activities.id, activityId)).get();
  if (!row) redirect('/courses');
  await requireCourseAccess(userId, row.courseId);
  const enrollment = await db.select({ role: enrollments.role }).from(enrollments).where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, row.courseId), activeEnrollmentCondition())).get();
  if (enrollment?.role === 'student') {
    const activity = await db.select().from(activities).where(eq(activities.id, activityId)).get();
    const groupAllowed = !row.groupId || row.groupMode !== 'separate' || Boolean(await db.select({ id: courseGroupMembers.id }).from(courseGroupMembers).where(and(eq(courseGroupMembers.groupId, row.groupId), eq(courseGroupMembers.userId, userId))).get());
    if (!activity || !groupAllowed || !await isActivityAvailable(activity, userId)) redirect(`/courses/${row.courseId}`);
  }
  return row.courseId;
}

export async function getVisibleCourse(courseId: string) {
  const now = new Date();
  return db.query.courses.findFirst({
    where: and(
      eq(courses.id, courseId),
      eq(courses.status, 'published'),
      eq(courses.visible, true),
      isNull(courses.archivedAt),
      or(isNull(courses.startDate), lte(courses.startDate, now)),
      or(isNull(courses.endDate), gt(courses.endDate, now)),
    ),
  });
}
