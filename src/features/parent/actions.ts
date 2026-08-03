'use server';

import { and, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { generateId } from '@/lib/crypto';
import { logAudit } from '@/server/audit/log';
import { requireUser } from '@/server/auth/session';
import { requireCapability } from '@/server/auth/authorization';
import { db } from '@/server/db';
import { parentStudentLinks } from '@/server/db/schema/parent_child';
import { users } from '@/server/db/schema/users';

const linkSchema = z.object({ parentId: z.string().regex(/^[a-f0-9]{32}$/), studentId: z.string().regex(/^[a-f0-9]{32}$/), relationship: z.enum(['father', 'mother', 'guardian']) });
const idSchema = z.string().regex(/^[a-f0-9]{32}$/);

export async function createParentLinkAction(formData: FormData) {
  const admin = await requireUser();
  await requireCapability('parent_link.write');
  const parsed = linkSchema.safeParse({ parentId: formData.get('parentId'), studentId: formData.get('studentId'), relationship: formData.get('relationship') });
  if (!parsed.success) redirect('/admin/links');
  const [parent, student] = await Promise.all([
    db.select({ id: users.id }).from(users).where(and(eq(users.id, parsed.data.parentId), eq(users.roleId, 'parent'))).get(),
    db.select({ id: users.id }).from(users).where(and(eq(users.id, parsed.data.studentId), eq(users.roleId, 'student'))).get(),
  ]);
  if (!parent || !student) redirect('/admin/links');
  await db.insert(parentStudentLinks).values({ id: generateId(), ...parsed.data, approved: true });
  await logAudit(admin.id, 'parent_link.created', 'parent_student_link', parsed.data.studentId, { parentId: parsed.data.parentId });
  revalidatePath('/admin/links');
  redirect('/admin/links');
}

export async function revokeParentLinkAction(formData: FormData) {
  const admin = await requireUser();
  await requireCapability('parent_link.write');
  const id = idSchema.safeParse(formData.get('id'));
  if (!id.success) redirect('/admin/links');
  await db.update(parentStudentLinks).set({ approved: false, expiresAt: new Date() }).where(eq(parentStudentLinks.id, id.data));
  await logAudit(admin.id, 'parent_link.revoked', 'parent_student_link', id.data);
  revalidatePath('/admin/links');
  redirect('/admin/links');
}
