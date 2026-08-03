'use server';

import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { isCalendarReminderOffsets } from '@/features/calendar/reminder-offsets';
import { generateId } from '@/lib/crypto';
import { logAudit } from '@/server/audit/log';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { appSettings, backgroundJobs } from '@/server/db/schema/operations';

export async function saveSettingAction(formData: FormData) {
  const user = await requireUser(); await requireCapability('role.manage');
  const key = String(formData.get('key') ?? '').trim(); const value = String(formData.get('value') ?? '').trim();
  const numericSettings = new Set(["auth_login_max_attempts", "auth_login_window_seconds"]);
  const allowedSettings = new Set(["branding_name", "timezone", "locale", "email_provider", "sms_provider", "file_policy", "feature_flags", "calendar_reminder_offsets", ...numericSettings]);
  const numericValue = Number.parseInt(value, 10);
  if (!allowedSettings.has(key) || !value || (numericSettings.has(key) && (!Number.isSafeInteger(numericValue) || numericValue < (key === "auth_login_max_attempts" ? 3 : 60) || numericValue > (key === "auth_login_max_attempts" ? 20 : 86_400))) || (key === "calendar_reminder_offsets" && !isCalendarReminderOffsets(value))) redirect("/admin/operations");
  await db.insert(appSettings).values({ key, value, updatedBy: user.id, updatedAt: new Date() }).onConflictDoUpdate({ target: appSettings.key, set: { value, updatedBy: user.id, updatedAt: new Date() } });
  await logAudit(user.id, 'operations.setting_updated', 'setting', key);
  redirect('/admin/operations');
}

export async function retryJobAction(formData: FormData) {
  const user = await requireUser(); await requireCapability('role.manage');
  const id = String(formData.get('jobId') ?? ''); if (!id) redirect('/admin/operations');
  await db.update(backgroundJobs).set({ status: 'scheduled', attempts: 0, lastError: null, scheduledFor: new Date(), updatedAt: new Date() }).where(eq(backgroundJobs.id, id));
  await logAudit(user.id, 'operations.job_retried', 'background_job', id);
  redirect('/admin/operations');
}

export async function createJobAction(formData: FormData) {
  const user = await requireUser(); await requireCapability('role.manage');
  const name = String(formData.get('name') ?? '').trim(); if (!name) redirect('/admin/operations');
  const id = generateId(); await db.insert(backgroundJobs).values({ id, name, status: 'scheduled', scheduledFor: new Date() });
  await logAudit(user.id, 'operations.job_created', 'background_job', id);
  redirect('/admin/operations');
}
