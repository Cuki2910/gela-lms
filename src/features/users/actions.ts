"use server";

import { revalidatePath } from "next/cache";

import { createHash } from 'node:crypto';
import { and, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/server/db";
import { users } from "@/server/db/schema/users";
import { loginAttempts } from "@/server/db/schema/login_attempts";
import { academicUnits } from '@/server/db/schema/academic_units';
import { userImportBatches } from '@/server/db/schema/user_imports';
import { logAudit } from "@/server/audit/log";
import { redirectWithActionError } from '@/server/audit/action-error';
import { requireUser } from "@/server/auth/session";
import { hasCapability, requireCapability, requireScopedCapability } from '@/server/auth/authorization';
import { hashPassword, generateId, verifyPassword } from "@/lib/crypto";
import { previewUserCsv, previewUserXlsx, userImportRowsSchema } from './csv';
import { z } from 'zod';

export async function createUserAction(formData: FormData) {
  const admin = await requireUser();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const roleId = String(formData.get("roleId") ?? "student");
  const studentCode = String(formData.get('studentCode') ?? '').trim() || null;
  const teacherCode = String(formData.get('teacherCode') ?? '').trim() || null;
  const campusId = String(formData.get('campusId') ?? '').trim() || null;
  const status = String(formData.get('status') ?? 'active') as 'pending' | 'active' | 'suspended' | 'archived' | 'graduated' | 'left';

  if (!name || !email || !password || password.length < 6 || !['pending', 'active', 'suspended', 'archived', 'graduated', 'left'].includes(status)) {
    return redirectWithActionError(admin.id, '/admin/users', 'validation', 'user.create_failed');
  }
  if (campusId) {
    const campus = await db.select({ id: academicUnits.id, type: academicUnits.type, active: academicUnits.active }).from(academicUnits).where(eq(academicUnits.id, campusId)).get();
    if (!campus || !campus.active || !['campus', 'school'].includes(campus.type)) return redirectWithActionError(admin.id, '/admin/users', 'validation', 'user.create_failed');
    await requireScopedCapability('user.write', 'organization', campusId);
  } else await requireCapability('user.write');

  const existing = await db.select().from(users).where(eq(users.email, email)).get();
  if (existing) {
    return redirectWithActionError(admin.id, '/admin/users', 'exists', 'user.create_failed');
  }
  if (studentCode && await db.select({ id: users.id }).from(users).where(eq(users.studentCode, studentCode)).get()) return redirectWithActionError(admin.id, '/admin/users', 'student-code-exists', 'user.create_failed');
  if (teacherCode && await db.select({ id: users.id }).from(users).where(eq(users.teacherCode, teacherCode)).get()) return redirectWithActionError(admin.id, '/admin/users', 'teacher-code-exists', 'user.create_failed');

  const id = generateId();
  await db.insert(users).values({
    id,
    name,
    email,
    passwordHash: hashPassword(password),
    roleId,
    status,
    studentCode,
    teacherCode,
    campusId,
    mustChangePassword: true,
  });
  await logAudit(admin.id, "user.created", "user", id);

  redirect("/admin/users?created=1");
}

export async function updateUserAction(formData: FormData) {
  const currentUser = await requireUser();
  const targetId = String(formData.get("userId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const locale = String(formData.get('locale') ?? 'vi-VN').trim();
  const timezone = String(formData.get('timezone') ?? 'Asia/Ho_Chi_Minh').trim();

  if (!targetId || !name || !['vi-VN', 'en-US'].includes(locale) || !['Asia/Ho_Chi_Minh', 'Asia/Bangkok', 'UTC'].includes(timezone)) return;

  const isAdmin = await hasCapability('user.write');
  const isSelf = currentUser.id === targetId;

  if (!isAdmin && !isSelf) redirect("/");

  const targetUser = await db.query.users.findFirst({
    where: eq(users.id, targetId),
  });
  const previousRoleId = targetUser?.roleId;
  const previousStatus = targetUser?.status;
  const updates: Record<string, unknown> = { name, phone, locale, timezone, updatedAt: new Date() };

  // Only admin can change role and status
  if (isAdmin && !isSelf) {
    const roleId = formData.get("roleId");
    const status = formData.get("status");
    if (roleId) updates.roleId = String(roleId);
    if (status) updates.status = String(status);
    if (roleId || status) updates.sessionVersion = sql`coalesce(${users.sessionVersion}, 0) + 1`;
  }

  // Password change
  const newPassword = String(formData.get("newPassword") ?? "");
  const currentPassword = String(formData.get('currentPassword') ?? '');
  if (newPassword) {
    if (newPassword.length < 6 || (isSelf && !targetUser?.mustChangePassword && !verifyPassword(currentPassword, targetUser?.passwordHash ?? null))) return;
    updates.passwordHash = hashPassword(newPassword);
    updates.sessionVersion = sql`coalesce(${users.sessionVersion}, 0) + 1`;
    if (isSelf) updates.mustChangePassword = false;
  }

  await db.update(users).set(updates).where(eq(users.id, targetId));
  if (isSelf) await logAudit(currentUser.id, 'user.profile_updated', 'user', targetId, { passwordChanged: Boolean(newPassword) });
  if (updates.roleId && updates.roleId !== previousRoleId) {
    await logAudit(currentUser.id, "user.role_changed", "user", targetId, {
      from: previousRoleId,
      to: updates.roleId,
    });
  }
  if (updates.status && updates.status !== previousStatus) {
    await logAudit(currentUser.id, "user.status_changed", "user", targetId, {
      from: previousStatus,
      to: updates.status,
    });
  }

  if (isSelf) redirect("/profile");
  redirect("/admin/users");
}


const userStatusSchema = z.enum(['pending', 'active', 'suspended', 'archived', 'graduated', 'left']);

export async function setUserStatusAction(formData: FormData) {
  const admin = await requireUser();
  await requireCapability('user.write');
  const userId = String(formData.get('userId') ?? '').trim();
  const status = userStatusSchema.safeParse(formData.get('status'));
  if (!userId || !status.success || userId === admin.id) return redirect('/admin/users');
  const target = await db.select({ id: users.id, status: users.status }).from(users).where(eq(users.id, userId)).get();
  if (!target || target.status === status.data) return redirect('/admin/users');
  await db.update(users).set({
    status: status.data,
    sessionVersion: sql`coalesce(${users.sessionVersion}, 0) + 1`,
    updatedAt: new Date(),
  }).where(eq(users.id, userId));
  await logAudit(admin.id, 'user.status_changed', 'user', userId, { from: target.status, to: status.data });
  redirect('/admin/users');
}

export async function deleteUserAction(formData: FormData) {
  const admin = await requireUser();
  await requireCapability('user.write');
  const targetId = String(formData.get("userId") ?? "");
  if (!targetId) return;

  // Soft delete
  await db.update(users)
    .set({ deletedAt: new Date(), status: "suspended" })
    .where(eq(users.id, targetId));
  await logAudit(admin.id, "user.suspended", "user", targetId);

  redirect("/admin/users");
}

export async function setUserLocaleAction(formData: FormData) {
  const user = await requireUser();
  const locale = String(formData.get('locale') ?? '').trim();
  const returnTo = String(formData.get('returnTo') ?? '/').trim();
  if (!['vi-VN', 'en-US'].includes(locale) || !returnTo.startsWith('/') || returnTo.startsWith('//')) return;
  await db.update(users).set({ locale, updatedAt: new Date() }).where(eq(users.id, user.id));
  revalidatePath(returnTo, 'layout');
}


export async function unlockUserAction(formData: FormData) {
  const admin = await requireUser();
  await requireCapability('user.write');
  const userId = String(formData.get('userId') ?? '').trim();
  const target = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.id, userId)).get();
  if (!target) return redirect('/admin/users');
  await db.delete(loginAttempts).where(eq(loginAttempts.identifier, target.email));
  await logAudit(admin.id, 'user.login_unlocked', 'user', target.id);
  redirect('/admin/users');
}

export async function revokeUserSessionsAction(formData: FormData) {
  const admin = await requireUser();
  await requireCapability('user.write');
  const userId = String(formData.get('userId') ?? '').trim();
  if (!userId || userId === admin.id) return redirect('/admin/users');
  const target = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).get();
  if (!target) return redirect('/admin/users');
  await db.update(users).set({ sessionVersion: sql`coalesce(${users.sessionVersion}, 0) + 1`, sessionInvalidBefore: new Date(), updatedAt: new Date() }).where(eq(users.id, userId));
  await logAudit(admin.id, 'user.sessions_revoked', 'user', userId);
  redirect('/admin/users');
}

export async function resetUserMfaAction(formData: FormData) {
  const admin = await requireUser();
  await requireCapability('user.write');
  const targetId = String(formData.get('userId') ?? '');
  if (!targetId || targetId === admin.id) redirect('/admin/users');
  await db.update(users).set({
    mfaEnabled: false,
    mfaRequired: false,
    mfaSecret: null,
    mfaRecoveryCodes: null,
    mfaRecoveryCodesPreview: null,
    sessionVersion: sql`coalesce(${users.sessionVersion}, 0) + 1`,
    updatedAt: new Date(),
  }).where(eq(users.id, targetId));
  await logAudit(admin.id, 'user.mfa_reset', 'user', targetId);
  redirect('/admin/users');
}

export async function setUserMfaRequiredAction(formData: FormData) {
  const admin = await requireUser();
  await requireCapability('user.write');
  const targetId = String(formData.get('userId') ?? '');
  const required = formData.get('required') === 'true';
  const target = await db.select({ mfaEnabled: users.mfaEnabled }).from(users).where(eq(users.id, targetId)).get();
  if (!target || (required && !target.mfaEnabled)) return redirectWithActionError(admin.id, '/admin/users', 'mfa', 'user.mfa_requirement_failed');
  await db.update(users).set({
    mfaRequired: required,
    sessionVersion: sql`coalesce(${users.sessionVersion}, 0) + 1`,
    updatedAt: new Date(),
  }).where(eq(users.id, targetId));
  await logAudit(admin.id, required ? 'user.mfa_required' : 'user.mfa_optional', 'user', targetId);
  redirect('/admin/users');
}

export async function previewUserImportAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('user.write');
  const file = formData.get('file');
  if (!(file instanceof File) || file.size > 1_000_000) return redirectWithActionError(actor.id, '/admin/users', 'import', 'user.import_preview_failed');
  const filename = file.name.toLowerCase();
  if (!filename.endsWith('.csv') && !filename.endsWith('.xlsx')) return redirectWithActionError(actor.id, '/admin/users', 'import', 'user.import_preview_failed');
  const fileHash = createHash('sha256')
    .update(Buffer.from(await file.arrayBuffer()))
    .digest('hex');
  const requestedKey = String(formData.get('idempotencyKey') ?? '').trim();
  const idempotencyKey = requestedKey || generateId();
  const existingBatch = await db.select({ id: userImportBatches.id }).from(userImportBatches).where(and(eq(userImportBatches.createdBy, actor.id), eq(userImportBatches.idempotencyKey, idempotencyKey))).get();
  if (existingBatch) redirect(`/admin/users?importBatch=${existingBatch.id}`);
  const preview = filename.endsWith('.xlsx') ? await previewUserXlsx(file) : previewUserCsv(await file.text());
  const emails = preview.rows.map((row) => row.email);
  for (const email of emails) if (await db.select({ id: users.id }).from(users).where(eq(users.email, email)).get()) preview.issues.push({ row: 0, message: `Existing email: ${email}` });
  const id = generateId();
  await db.insert(userImportBatches).values({ id, createdBy: actor.id, idempotencyKey, templateVersion: '1', fileHash, rowsJson: JSON.stringify(preview.rows.map((row) => ({ ...row, password: hashPassword(row.password) }))), issuesJson: JSON.stringify(preview.issues) });
  redirect(`/admin/users?importBatch=${id}`);
}

export async function applyUserImportAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('user.write');
  const batchId = String(formData.get('batchId') ?? '');
  const batch = await db.select().from(userImportBatches).where(eq(userImportBatches.id, batchId)).get();
  if (!batch || batch.createdBy !== actor.id) return redirectWithActionError(actor.id, '/admin/users', 'import', 'user.import_apply_failed');
  if (batch.status === 'applied') redirect('/admin/users?imported=1');
  let rows: Array<{ name: string; email: string; password: string; roleId: string }>;
  try {
    if (JSON.parse(batch.issuesJson).length) return redirectWithActionError(actor.id, '/admin/users', 'import', 'user.import_apply_failed');
    rows = userImportRowsSchema.parse(JSON.parse(batch.rowsJson));
  } catch {
    return redirectWithActionError(actor.id, '/admin/users', 'import', 'user.import_apply_failed');
  }
  try {
    await db.transaction(async (transaction) => { for (const row of rows) await transaction.insert(users).values({ id: generateId(), name: row.name, email: row.email, passwordHash: row.password, roleId: row.roleId, status: 'active', mustChangePassword: true }); await transaction.update(userImportBatches).set({ status: 'applied', appliedAt: new Date() }).where(and(eq(userImportBatches.id, batch.id), eq(userImportBatches.status, 'preview'))); });
  } catch {
    return redirectWithActionError(actor.id, '/admin/users', 'import-conflict', 'user.import_apply_failed');
  }
  await logAudit(actor.id, 'user.import_applied', 'user_import_batch', batch.id, { count: rows.length });
  redirect('/admin/users?imported=1');
}
