'use server';

import { createHash } from 'node:crypto';
import { and, eq, lt, ne, or } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { invalidateUserLearningCache } from '@/features/learning-cache';
import { generateId } from '@/lib/crypto';
import { logAudit } from '@/server/audit/log';
import { redirectWithActionError } from '@/server/audit/action-error';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { calendarEvents } from '@/server/db/schema/calendar';
import { courses } from '@/server/db/schema/courses';
import { timetableImportBatches } from '@/server/db/schema/timetable_imports';
import { users } from '@/server/db/schema/users';

import { timetableEventSchema } from './validators';
import { timeRangesOverlap } from './conflicts';

const path = '/admin/timetable';

function parseCsv(input: string) {
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (char === '"') {
      if (quoted && input[index + 1] === '"') { cell += char; index += 1; } else quoted = !quoted;
    } else if (char === ',' && !quoted) { rows.at(-1)?.push(cell); cell = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) { if (char === '\r' && input[index + 1] === '\n') index += 1; rows.at(-1)?.push(cell); rows.push([]); cell = ''; }
    else cell += char;
  }
  if (quoted) throw new Error('Unclosed quoted field');
  rows.at(-1)?.push(cell);
  return rows.filter((row) => row.some((value) => value.trim()));
}

function previewRows(input: string) {
  const [header = [], ...data] = parseCsv(input);
  const columns = header.map((value) => value.replace(/^\uFEFF/, '').trim());
  const required = ['courseId', 'title', 'eventDate'];
  if (required.some((column) => !columns.includes(column))) return { rows: [], issues: [{ row: 1, message: 'Missing required headers: courseId,title,eventDate' }] };
  const rows: Array<ReturnType<typeof timetableEventSchema.parse>> = [];
  const issues: Array<{ row: number; message: string }> = [];
  data.forEach((values, index) => {
    const value = Object.fromEntries(columns.map((column, columnIndex) => [column, values[columnIndex]?.trim() ?? '']));
    const parsed = timetableEventSchema.safeParse({ ...value, meetingDurationMinutes: value.meetingDurationMinutes || '60' });
    if (parsed.success) rows.push(parsed.data); else issues.push({ row: index + 2, message: parsed.error.issues.map((issue) => issue.message).join('; ') });
  });
  return { rows, issues };
}

async function hasTimetableConflict(row: ReturnType<typeof timetableEventSchema.parse>) {
  const endsAt = new Date(row.eventDate.getTime() + row.meetingDurationMinutes * 60_000);
  const resources = [eq(calendarEvents.courseId, row.courseId)];
  if (row.teacherId) resources.push(eq(calendarEvents.teacherId, row.teacherId));
  if (row.homeroomId) resources.push(eq(calendarEvents.homeroomId, row.homeroomId));
  if (row.room) resources.push(eq(calendarEvents.room, row.room));
  const rows = await db.select({ eventDate: calendarEvents.eventDate, meetingDurationMinutes: calendarEvents.meetingDurationMinutes }).from(calendarEvents).where(and(lt(calendarEvents.eventDate, endsAt), ne(calendarEvents.meetingStatus, 'cancelled'), or(...resources))).all();
  return rows.some((existing) => timeRangesOverlap(row.eventDate, row.meetingDurationMinutes, existing.eventDate, existing.meetingDurationMinutes));
}

export async function getTimetableImportBatch(id: string, createdBy: string) {
  return db.select().from(timetableImportBatches).where(and(eq(timetableImportBatches.id, id), eq(timetableImportBatches.createdBy, createdBy))).get();
}

export async function previewTimetableImportAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('calendar.write');
  const file = formData.get('file');
  if (!(file instanceof File) || file.size > 1_000_000 || !file.name.toLowerCase().endsWith('.csv')) return redirectWithActionError(actor.id, path, 'import', 'timetable.import_preview_failed');
  const raw = await file.text();
  const fileHash = createHash('sha256').update(raw).digest('hex');
  const idempotencyKey = String(formData.get('idempotencyKey') ?? '').trim() || generateId();
  const existing = await db.select({ id: timetableImportBatches.id }).from(timetableImportBatches).where(and(eq(timetableImportBatches.createdBy, actor.id), eq(timetableImportBatches.idempotencyKey, idempotencyKey))).get();
  if (existing) redirect(`${path}?importBatch=${existing.id}`);
  let preview: ReturnType<typeof previewRows>;
  try { preview = previewRows(raw); } catch { return redirectWithActionError(actor.id, path, 'import', 'timetable.import_preview_failed'); }
  for (const row of preview.rows) {
    if (!await db.select({ id: courses.id }).from(courses).where(eq(courses.id, row.courseId)).get()) preview.issues.push({ row: 0, message: `Unknown course: ${row.courseId}` });
    if (row.teacherId && !await db.select({ id: users.id }).from(users).where(eq(users.id, row.teacherId)).get()) preview.issues.push({ row: 0, message: `Unknown teacher: ${row.teacherId}` });
    if (await hasTimetableConflict(row)) preview.issues.push({ row: 0, message: `Schedule conflict: ${row.title}` });
  }
  const id = generateId();
  await db.insert(timetableImportBatches).values({ id, createdBy: actor.id, idempotencyKey, fileHash, rowsJson: JSON.stringify(preview.rows), issuesJson: JSON.stringify(preview.issues), reportJson: JSON.stringify({ validRows: preview.rows.length, issues: preview.issues.length, dryRun: true }) });
  redirect(`${path}?importBatch=${id}`);
}

export async function applyTimetableImportAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('calendar.write');
  const batchId = String(formData.get('batchId') ?? '').trim();
  const batch = await getTimetableImportBatch(batchId, actor.id);
  if (!batch || batch.status === 'applied') return redirectWithActionError(actor.id, path, 'import', 'timetable.import_apply_failed');
  let rows: Array<ReturnType<typeof timetableEventSchema.parse>>;
  try { if (JSON.parse(batch.issuesJson).length) return redirectWithActionError(actor.id, path, 'import-validation', 'timetable.import_apply_failed'); rows = JSON.parse(batch.rowsJson).map((row: unknown) => timetableEventSchema.parse(row)); } catch { return redirectWithActionError(actor.id, path, 'import', 'timetable.import_apply_failed'); }
  for (const courseId of new Set(rows.map((row) => row.courseId))) await requireCapability('calendar.write', courseId);
  let created = 0;
  let skipped = 0;
  await db.transaction(async (transaction) => {
    for (const row of rows) {
      const existing = await transaction.select({ id: calendarEvents.id }).from(calendarEvents).where(and(eq(calendarEvents.courseId, row.courseId), eq(calendarEvents.title, row.title), eq(calendarEvents.eventDate, row.eventDate), eq(calendarEvents.eventType, 'timetable'))).get();
      if (existing || await hasTimetableConflict(row)) { skipped += 1; continue; }
      await transaction.insert(calendarEvents).values({ id: generateId(), ...row, eventType: 'timetable', meetingStatus: 'scheduled' });
      created += 1;
    }
    await transaction.update(timetableImportBatches).set({ status: 'applied', appliedAt: new Date(), reportJson: JSON.stringify({ created, skipped, dryRun: false }) }).where(and(eq(timetableImportBatches.id, batch.id), eq(timetableImportBatches.status, 'preview')));
  });
  await logAudit(actor.id, 'timetable.import_applied', 'timetable_import_batch', batch.id, { created, skipped, idempotencyKey: batch.idempotencyKey });
  invalidateUserLearningCache(actor.id, ['calendar'], ['calendar']);
  redirect(`${path}?importBatch=${batch.id}`);
}
