'use server';

import { and, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { generateId } from '@/lib/crypto';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { logAudit } from '@/server/audit/log';
import { db } from '@/server/db';
import { cohortCourseEnrollments, cohortMembers, cohorts } from '@/server/db/schema/cohorts';
import { enrollments } from '@/server/db/schema/courses';
import { users } from '@/server/db/schema/users';

async function requireCohortAdmin() {
  const user = await requireUser();
  await requireCapability('user.write');
  return user;
}

export async function createCohortAction(formData: FormData) {
  const user = await requireCohortAdmin();
  const name = String(formData.get('name') ?? '').trim();
  if (!name) redirect('/admin/cohorts');
  const id = generateId();
  await db.insert(cohorts).values({ id, name, description: String(formData.get('description') ?? '').trim() || null, createdBy: user.id }).onConflictDoNothing();
  await logAudit(user.id, 'cohort.created', 'cohort', id);
  redirect('/admin/cohorts');
}

export async function setCohortMemberAction(formData: FormData) {
  const user = await requireCohortAdmin();
  const cohortId = String(formData.get('cohortId') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const status = formData.get('status') === 'removed' ? 'removed' : 'active';
  const target = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).get();
  if (!cohortId || !target) redirect('/admin/cohorts');
  const existing = await db.select().from(cohortMembers).where(and(eq(cohortMembers.cohortId, cohortId), eq(cohortMembers.userId, target.id))).get();
  if (existing) await db.update(cohortMembers).set({ status, removedAt: status === 'removed' ? new Date() : null }).where(eq(cohortMembers.id, existing.id));
  else await db.insert(cohortMembers).values({ id: generateId(), cohortId, userId: target.id, status });
  await logAudit(user.id, `cohort.member_${status}`, 'cohort', cohortId, { userId: target.id });
  redirect('/admin/cohorts');
}

export async function setCohortCourseAction(formData: FormData) {
  const user = await requireCohortAdmin();
  const cohortId = String(formData.get('cohortId') ?? '').trim(); const courseId = String(formData.get('courseId') ?? '').trim();
  if (!cohortId || !courseId) redirect('/admin/cohorts');
  await db.insert(cohortCourseEnrollments).values({ id: generateId(), cohortId, courseId, role: 'student', status: 'active' }).onConflictDoNothing();
  await logAudit(user.id, 'cohort.course_mapped', 'cohort', cohortId, { courseId });
  redirect('/admin/cohorts');
}

export async function syncCohortAction(formData: FormData) {
  const user = await requireCohortAdmin(); const cohortId = String(formData.get('cohortId') ?? '').trim();
  const [members, mappings] = await Promise.all([db.select().from(cohortMembers).where(and(eq(cohortMembers.cohortId, cohortId), eq(cohortMembers.status, 'active'))).all(), db.select().from(cohortCourseEnrollments).where(eq(cohortCourseEnrollments.cohortId, cohortId)).all()]);
  for (const member of members) for (const mapping of mappings) {
    const existing = await db.select().from(enrollments).where(and(eq(enrollments.userId, member.userId), eq(enrollments.courseId, mapping.courseId))).get();
    if (!existing) await db.insert(enrollments).values({ id: generateId(), userId: member.userId, courseId: mapping.courseId, role: mapping.role, status: mapping.status, source: 'cohort', cohortId, effectiveFrom: mapping.effectiveFrom, effectiveUntil: mapping.effectiveUntil });
  }
  await logAudit(user.id, 'cohort.synced', 'cohort', cohortId, { members: members.length, courses: mappings.length });
  redirect('/admin/cohorts');
}
