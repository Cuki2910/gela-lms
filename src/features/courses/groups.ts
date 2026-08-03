'use server';

import { and, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { generateId } from '@/lib/crypto';
import { logAudit } from '@/server/audit/log';
import { redirectWithActionError } from '@/server/audit/action-error';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { courseGroupMembers, courseGroups, courses, enrollments } from '@/server/db/schema/courses';
import { users } from '@/server/db/schema/users';

import { activeEnrollmentCondition } from './enrollment-access';
import { requireCourseRole } from './access';

function groupsPath(courseId: string) {
  return `/courses/${courseId}/groups`;
}

export async function getCourseGroups(courseId: string) {
  const [course, groups, members] = await Promise.all([
    db.select({ id: courses.id, groupMode: courses.groupMode }).from(courses).where(eq(courses.id, courseId)).get(),
    db.select().from(courseGroups).where(eq(courseGroups.courseId, courseId)).all(),
    db.select({ groupId: courseGroupMembers.groupId, userId: users.id, name: users.name, email: users.email }).from(courseGroupMembers).innerJoin(users, eq(courseGroupMembers.userId, users.id)).all(),
  ]);
  return { course, groups: groups.map((group) => ({ ...group, members: members.filter((member) => member.groupId === group.id) })) };
}

export async function setCourseGroupModeAction(formData: FormData) {
  const actor = await requireUser();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const groupMode = String(formData.get('groupMode') ?? '').trim();
  if (!courseId || !['none', 'separate', 'visible'].includes(groupMode)) redirect('/courses');
  await requireCourseRole(actor.id, courseId, ['teacher']);
  await db.update(courses).set({ groupMode: groupMode as 'none' | 'separate' | 'visible', updatedAt: new Date() }).where(eq(courses.id, courseId));
  await logAudit(actor.id, 'course.group_mode_changed', 'course', courseId, { groupMode });
  revalidatePath(groupsPath(courseId));
  redirect(groupsPath(courseId));
}

export async function createCourseGroupAction(formData: FormData) {
  const actor = await requireUser();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const name = String(formData.get('name') ?? '').trim();
  if (!courseId || !name || name.length > 120) redirect('/courses');
  await requireCourseRole(actor.id, courseId, ['teacher']);
  const id = generateId();
  await db.insert(courseGroups).values({ id, courseId, name }).onConflictDoNothing();
  await logAudit(actor.id, 'course.group_created', 'course_group', id, { courseId, name });
  revalidatePath(groupsPath(courseId));
  redirect(groupsPath(courseId));
}

export async function addCourseGroupMemberAction(formData: FormData) {
  const actor = await requireUser();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const groupId = String(formData.get('groupId') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  if (!courseId || !groupId || !email) redirect('/courses');
  await requireCourseRole(actor.id, courseId, ['teacher']);
  const [group, student] = await Promise.all([
    db.select().from(courseGroups).where(and(eq(courseGroups.id, groupId), eq(courseGroups.courseId, courseId))).get(),
    db.select({ id: users.id }).from(users).innerJoin(enrollments, eq(users.id, enrollments.userId)).where(and(eq(users.email, email), eq(enrollments.courseId, courseId), eq(enrollments.role, 'student'), activeEnrollmentCondition())).get(),
  ]);
  if (!group || !student) { await redirectWithActionError(actor.id, groupsPath(courseId), 'student', 'course.group_member_rejected', { courseId, groupId, email }); return; }
  await db.insert(courseGroupMembers).values({ id: generateId(), groupId, userId: student.id }).onConflictDoNothing();
  await logAudit(actor.id, 'course.group_member_added', 'course_group', groupId, { userId: student.id });
  revalidatePath(groupsPath(courseId));
  redirect(groupsPath(courseId));
}
