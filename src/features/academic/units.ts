'use server';

import { asc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { generateId } from '@/lib/crypto';
import { logAudit } from '@/server/audit/log';
import { redirectWithActionError } from '@/server/audit/action-error';
import { requireCapability, requireScopedCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { academicUnits } from '@/server/db/schema/academic_units';

const path = '/admin/units';
const unitSchema = z.object({
  name: z.string().trim().min(1).max(120),
  code: z.string().trim().min(1).max(32).transform((value) => value.toUpperCase()),
  type: z.enum(['organization', 'campus', 'school']),
  parentId: z.string().trim().max(64),
});

export async function getAcademicUnits() {
  return db.select().from(academicUnits).orderBy(asc(academicUnits.type), asc(academicUnits.name)).all();
}

export async function createAcademicUnitAction(formData: FormData) {
  const actor = await requireUser();
  const parsed = unitSchema.safeParse({ name: formData.get('name'), code: formData.get('code'), type: formData.get('type'), parentId: formData.get('parentId') ?? '' });
  if (!parsed.success) redirect(path);
  const parent = parsed.data.parentId ? await db.select().from(academicUnits).where(eq(academicUnits.id, parsed.data.parentId)).get() : null;
  if (parsed.data.type === 'organization' ? parent : !parent) { await redirectWithActionError(actor.id, path, 'parent', 'academic.unit_rejected'); return; }
  if (parent) {
    await requireScopedCapability('academic.write', 'organization', parent.id);
    if ((parsed.data.type === 'campus' && parent.type !== 'organization') || (parsed.data.type === 'school' && !['organization', 'campus'].includes(parent.type))) { await redirectWithActionError(actor.id, path, 'parent', 'academic.unit_rejected'); return; }
  } else await requireCapability('academic.write');
  const id = generateId();
  await db.insert(academicUnits).values({ id, ...parsed.data, parentId: parsed.data.parentId || null });
  await logAudit(actor.id, 'academic.unit_created', 'academic_unit', id, parsed.data);
  revalidatePath(path);
  redirect(path);
}
