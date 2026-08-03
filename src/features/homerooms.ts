'use server';

import { and, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { generateId } from '@/lib/crypto';
import { parseDateTimeLocal } from '@/lib/date-time';
import { logAudit } from '@/server/audit/log';
import { redirectWithActionError } from '@/server/audit/action-error';
import { requireScopedCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { academicUnits } from '@/server/db/schema/academic_units';
import { homeroomMemberships, homerooms } from '@/server/db/schema/homerooms';
import { users } from '@/server/db/schema/users';

const path = '/admin/homerooms';
const homeroomSchema = z.object({
  campusId: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  capacity: z.coerce.number().int().min(1).max(500),
  teacherEmail: z.string().trim().email().or(z.literal('')),
});

export async function getHomerooms() {
  const [rooms, memberships] = await Promise.all([
    db.select().from(homerooms).all(),
    db.select().from(homeroomMemberships).where(eq(homeroomMemberships.status, 'active')).all(),
  ]);
  return rooms.map((room) => ({ ...room, studentCount: memberships.filter((membership) => membership.homeroomId === room.id).length }));
}

export async function createHomeroomAction(formData: FormData) {
  const actor = await requireUser();
  const parsed = homeroomSchema.safeParse({ campusId: formData.get('campusId'), name: formData.get('name'), capacity: formData.get('capacity'), teacherEmail: formData.get('teacherEmail') ?? '' });
  if (!parsed.success) { await redirectWithActionError(actor.id, path, 'validation', 'homeroom.create_rejected'); return; }
  const campus = await db.select({ id: academicUnits.id, active: academicUnits.active, type: academicUnits.type }).from(academicUnits).where(eq(academicUnits.id, parsed.data.campusId)).get();
  if (!campus || !campus.active || !['campus', 'school'].includes(campus.type)) return redirectWithActionError(actor.id, path, 'campus', 'homeroom.create_rejected');
  await requireScopedCapability('academic.write', 'organization', campus.id);
  const teacher = parsed.data.teacherEmail ? await db.select({ id: users.id, roleId: users.roleId }).from(users).where(eq(users.email, parsed.data.teacherEmail.toLowerCase())).get() : null;
  if (parsed.data.teacherEmail && (!teacher || teacher.roleId !== 'teacher')) return redirectWithActionError(actor.id, path, 'teacher', 'homeroom.create_rejected');
  const id = generateId();
  await db.insert(homerooms).values({ id, campusId: campus.id, name: parsed.data.name, capacity: parsed.data.capacity, enforceCapacity: formData.get('enforceCapacity') === 'on', teacherId: teacher?.id ?? null });
  await logAudit(actor.id, 'homeroom.created', 'homeroom', id, { ...parsed.data, teacherId: teacher?.id ?? null });
  revalidatePath(path);
  redirect(path);
}

export async function assignHomeroomStudentAction(formData: FormData) {
  const actor = await requireUser();
  const homeroomId = String(formData.get('homeroomId') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const effectiveFrom = String(formData.get('effectiveFrom') ?? '').trim();
  if (!homeroomId || !email) { await redirectWithActionError(actor.id, path, 'validation', 'homeroom.assignment_rejected'); return; }
  const room = await db.select().from(homerooms).where(eq(homerooms.id, homeroomId)).get();
  const student = await db.select({ id: users.id, roleId: users.roleId }).from(users).where(eq(users.email, email)).get();
  if (!room || !student || student.roleId !== 'student') { await redirectWithActionError(actor.id, path, 'student', 'homeroom.assignment_rejected'); return; }
  await requireScopedCapability('academic.write', 'organization', room.campusId);
  const startsAt = effectiveFrom ? parseDateTimeLocal(effectiveFrom, actor.timezone) : new Date();
  if (!startsAt || Number.isNaN(startsAt.getTime())) { await redirectWithActionError(actor.id, path, 'validation', 'homeroom.assignment_rejected'); return; }
  const active = await db.select().from(homeroomMemberships).where(and(eq(homeroomMemberships.homeroomId, room.id), eq(homeroomMemberships.studentId, student.id), eq(homeroomMemberships.status, 'active'))).get();
  const activeMembers = await db.select({ id: homeroomMemberships.id }).from(homeroomMemberships).where(and(eq(homeroomMemberships.homeroomId, room.id), eq(homeroomMemberships.status, 'active'))).all();
  const transfers = await db.select({ id: homeroomMemberships.id, campusId: homerooms.campusId }).from(homeroomMemberships).innerJoin(homerooms, eq(homeroomMemberships.homeroomId, homerooms.id)).where(and(eq(homeroomMemberships.studentId, student.id), eq(homeroomMemberships.status, 'active'))).all();
  if (!active && room.enforceCapacity && activeMembers.length >= room.capacity) { await redirectWithActionError(actor.id, path, 'capacity', 'homeroom.assignment_rejected', { homeroomId }); return; }
  await db.transaction(async (transaction) => {
    const transferIds = transfers.filter((membership) => membership.campusId === room.campusId).map((membership) => membership.id);
    if (transferIds.length) await transaction.update(homeroomMemberships).set({ status: 'ended', endedAt: startsAt, effectiveUntil: startsAt }).where(inArray(homeroomMemberships.id, transferIds));
    if (active) await transaction.update(homeroomMemberships).set({ status: 'active', effectiveFrom: startsAt, effectiveUntil: null, endedAt: null }).where(eq(homeroomMemberships.id, active.id));
    else await transaction.insert(homeroomMemberships).values({ id: generateId(), homeroomId: room.id, studentId: student.id, status: 'active', effectiveFrom: startsAt });
  });
  await logAudit(actor.id, 'homeroom.student_assigned', 'homeroom', room.id, { studentId: student.id, effectiveFrom: startsAt.toISOString() });
  revalidatePath(path);
  redirect(path);
}

export async function bulkAssignHomeroomStudentsAction(formData: FormData) {
  const actor = await requireUser();
  const homeroomId = String(formData.get('homeroomId') ?? '').trim();
  const emails = [...new Set(String(formData.get('emails') ?? '').split(/[\s,;]+/).map((email) => email.trim().toLowerCase()).filter(Boolean))];
  const effectiveFromValue = String(formData.get('effectiveFrom') ?? '').trim();
  if (!homeroomId || emails.length === 0 || emails.length > 500) return redirectWithActionError(actor.id, path, 'validation', 'homeroom.bulk_assignment_rejected');
  const room = await db.select().from(homerooms).where(eq(homerooms.id, homeroomId)).get();
  const startsAt = effectiveFromValue ? parseDateTimeLocal(effectiveFromValue, actor.timezone) : new Date();
  if (!room || !startsAt || Number.isNaN(startsAt.getTime())) return redirectWithActionError(actor.id, path, 'validation', 'homeroom.bulk_assignment_rejected');
  await requireScopedCapability('academic.write', 'organization', room.campusId);
  const students = await db.select({ id: users.id, email: users.email, roleId: users.roleId }).from(users).where(inArray(users.email, emails)).all();
  if (students.length !== emails.length || students.some((student) => student.roleId !== 'student')) return redirectWithActionError(actor.id, path, 'student', 'homeroom.bulk_assignment_rejected');
  const activeTarget = await db.select({ studentId: homeroomMemberships.studentId }).from(homeroomMemberships).where(and(eq(homeroomMemberships.homeroomId, room.id), eq(homeroomMemberships.status, 'active'))).all();
  const existingIds = new Set(activeTarget.map((membership) => membership.studentId));
  const newStudents = students.filter((student) => !existingIds.has(student.id));
  if (room.enforceCapacity && activeTarget.length + newStudents.length > room.capacity) return redirectWithActionError(actor.id, path, 'capacity', 'homeroom.bulk_assignment_rejected');
  await db.transaction(async (transaction) => {
    for (const student of students) {
      const transfers = await transaction.select({ id: homeroomMemberships.id, campusId: homerooms.campusId }).from(homeroomMemberships).innerJoin(homerooms, eq(homeroomMemberships.homeroomId, homerooms.id)).where(and(eq(homeroomMemberships.studentId, student.id), eq(homeroomMemberships.status, 'active'))).all();
      const transferIds = transfers.filter((membership) => membership.campusId === room.campusId && membership.id).map((membership) => membership.id);
      if (transferIds.length) await transaction.update(homeroomMemberships).set({ status: 'ended', endedAt: startsAt, effectiveUntil: startsAt }).where(inArray(homeroomMemberships.id, transferIds));
      if (existingIds.has(student.id)) await transaction.update(homeroomMemberships).set({ status: 'active', effectiveFrom: startsAt, effectiveUntil: null, endedAt: null }).where(and(eq(homeroomMemberships.homeroomId, room.id), eq(homeroomMemberships.studentId, student.id)));
      else await transaction.insert(homeroomMemberships).values({ id: generateId(), homeroomId: room.id, studentId: student.id, status: 'active', effectiveFrom: startsAt });
    }
  });
  await logAudit(actor.id, 'homeroom.students_bulk_assigned', 'homeroom', room.id, { studentCount: students.length, effectiveFrom: startsAt.toISOString() });
  revalidatePath(path);
  redirect(path);
}
