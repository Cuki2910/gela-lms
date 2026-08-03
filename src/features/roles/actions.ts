'use server';

import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { generateId } from '@/lib/crypto';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { redirectWithActionError } from '@/server/audit/action-error';
import { db } from '@/server/db';
import { roleCapabilities, roles, userRoleAssignments } from '@/server/db/schema/roles';
import { users } from '@/server/db/schema/users';

const roleSchema = z.object({ id: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_-]{2,31}$/), name: z.string().trim().min(2).max(80) });

export async function createRoleAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('role.manage');
  const parsed = roleSchema.safeParse({ id: formData.get('id'), name: formData.get('name') });
  if (!parsed.success) return redirectWithActionError(actor.id, '/admin/roles', 'validation', 'role.create_failed');
  await db.insert(roles).values({ ...parsed.data, description: String(formData.get('description') ?? '').trim() || null }).onConflictDoNothing();
  redirect('/admin/roles');
}

export async function copyRoleAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('role.manage');
  const parsed = roleSchema.safeParse({ id: formData.get('id'), name: formData.get('name') });
  const sourceRoleId = String(formData.get('sourceRoleId') ?? '');
  if (!parsed.success || !sourceRoleId) return redirectWithActionError(actor.id, '/admin/roles', 'validation', 'role.copy_failed');
  await db.insert(roles).values({ ...parsed.data, description: `Copy of ${sourceRoleId}` });
  const source = await db.select().from(roleCapabilities).where(eq(roleCapabilities.roleId, sourceRoleId)).all();
  if (source.length > 0) await db.insert(roleCapabilities).values(source.map((capability) => ({ ...capability, id: generateId(), roleId: parsed.data.id })));
  redirect('/admin/roles');
}

export async function setRoleCapabilityAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('role.manage');
  const roleId = String(formData.get('roleId') ?? '');
  const capability = String(formData.get('capability') ?? '').trim();
  const scopeType = String(formData.get('scopeType') ?? 'system');
  const scopeId = String(formData.get('scopeId') ?? '').trim() || null;
  if (!roleId || !capability) return redirectWithActionError(actor.id, '/admin/roles', 'validation', 'role.capability_save_failed');
  await db.insert(roleCapabilities).values({ id: generateId(), roleId, capability, scopeType, scopeId, denied: formData.get('denied') === 'on' }).onConflictDoUpdate({ target: [roleCapabilities.roleId, roleCapabilities.capability, roleCapabilities.scopeType, roleCapabilities.scopeId], set: { denied: formData.get('denied') === 'on' } });
  redirect('/admin/roles');
}

const assignmentSchema = z.object({
  userId: z.string().trim().min(1),
  roleId: z.string().trim().min(1),
  scopeType: z.enum(['system', 'organization', 'category', 'course', 'class', 'group', 'user']),
  scopeId: z.string().trim().max(128),
}).refine((value) => value.scopeType === 'system' || Boolean(value.scopeId), { path: ['scopeId'] }).refine((value) => value.scopeType !== 'system' || !value.scopeId, { path: ['scopeId'] });

export async function assignUserRoleAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('role.manage');
  const parsed = assignmentSchema.safeParse({
    userId: formData.get('userId'),
    roleId: formData.get('roleId'),
    scopeType: formData.get('scopeType'),
    scopeId: String(formData.get('scopeId') ?? ''),
  });
  if (!parsed.success) return redirectWithActionError(actor.id, '/admin/roles', 'assignment', 'role.assignment_failed');
  const [user, role] = await Promise.all([
    db.select({ id: users.id }).from(users).where(eq(users.id, parsed.data.userId)).get(),
    db.select({ id: roles.id }).from(roles).where(eq(roles.id, parsed.data.roleId)).get(),
  ]);
  if (!user || !role) return redirectWithActionError(actor.id, '/admin/roles', 'assignment', 'role.assignment_failed');
  await db.insert(userRoleAssignments).values({
    id: generateId(),
    ...parsed.data,
    scopeId: parsed.data.scopeId || null,
  }).onConflictDoNothing();
  redirect('/admin/roles');
}

export async function revokeUserRoleAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('role.manage');
  const assignmentId = String(formData.get('assignmentId') ?? '');
  if (!assignmentId) return redirectWithActionError(actor.id, '/admin/roles', 'assignment', 'role.assignment_revoke_failed');
  await db.delete(userRoleAssignments).where(eq(userRoleAssignments.id, assignmentId));
  redirect('/admin/roles');
}
