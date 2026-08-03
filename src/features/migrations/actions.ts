'use server';

import { createHash } from 'node:crypto';

import { and, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { generateId } from '@/lib/crypto';
import { logAudit } from '@/server/audit/log';
import { redirectWithActionError } from '@/server/audit/action-error';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { calendarEvents } from '@/server/db/schema/calendar';
import { courses, courseSections, enrollments } from '@/server/db/schema/courses';
import { activities } from '@/server/db/schema/lessons';
import { legacyMigrationBatches } from '@/server/db/schema/migrations';

const migrationPath = '/admin/migrations';
const activityTypes = ['lesson', 'assignment', 'quiz', 'forum', 'attendance', 'survey', 'live_class'] as const;
const migrationRowSchema = z.object({
  legacyCourseId: z.string().max(120),
  courseTitle: z.string().trim().min(1).max(160),
  sectionTitle: z.string().trim().min(1).max(160),
  activityTitle: z.string().trim().max(160),
  activityType: z.enum(activityTypes),
  eventTitle: z.string().trim().max(160),
  eventDate: z.string().trim().max(64),
  meetingUrl: z.string().trim().max(2048),
});
const migrationRowsSchema = z.array(migrationRowSchema).min(1).max(1_000);

type MigrationIssue = { row: number; message: string };

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted && char === '"' && text[index + 1] === '"') { value += char; index += 1; continue; }
    if (char === '"') { quoted = !quoted; continue; }
    if (!quoted && char === ',') { row.push(value.trim()); value = ''; continue; }
    if (!quoted && (char === '\n' || char === '\r')) {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      row.push(value.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      value = '';
      continue;
    }
    value += char;
  }
  row.push(value.trim());
  if (row.some(Boolean)) rows.push(row);
  return quoted ? [] : rows;
}

function getValue(record: Record<string, string>, ...names: string[]) {
  return names.map((name) => record[name]).find((value) => value !== undefined) ?? '';
}

function previewLegacyCsv(text: string) {
  const matrix = parseCsv(text.replace(/^\uFEFF/, ''));
  const issues: MigrationIssue[] = [];
  if (matrix.length < 2) return { rows: [], issues: [{ row: 0, message: 'CSV needs a header and at least one data row.' }] };
  const headers = matrix[0].map((header) => header.trim().toLowerCase());
  if (!headers.includes('course_title') && !headers.includes('course')) return { rows: [], issues: [{ row: 0, message: 'Missing course_title column.' }] };
  if (matrix.length > 1_001) return { rows: [], issues: [{ row: 0, message: 'Maximum 1,000 data rows.' }] };
  const rows = matrix.slice(1).flatMap((cells, index) => {
    const record = Object.fromEntries(headers.map((header, column) => [header, cells[column] ?? '']));
    const candidate = {
      legacyCourseId: getValue(record, 'legacy_course_id', 'course_id'),
      courseTitle: getValue(record, 'course_title', 'course'),
      sectionTitle: getValue(record, 'section_title', 'section') || 'General',
      activityTitle: getValue(record, 'activity_title', 'activity'),
      activityType: getValue(record, 'activity_type', 'type') || 'lesson',
      eventTitle: getValue(record, 'event_title', 'event'),
      eventDate: getValue(record, 'event_date', 'date'),
      meetingUrl: getValue(record, 'meeting_url', 'url'),
    };
    const parsed = migrationRowSchema.safeParse(candidate);
    const rowNumber = index + 2;
    if (!parsed.success) { issues.push({ row: rowNumber, message: parsed.error.issues[0]?.message ?? 'Invalid row.' }); return []; }
    if (parsed.data.eventDate && Number.isNaN(new Date(parsed.data.eventDate).getTime())) { issues.push({ row: rowNumber, message: 'event_date must be a valid date.' }); return []; }
    if (parsed.data.meetingUrl && (!URL.canParse(parsed.data.meetingUrl) || new URL(parsed.data.meetingUrl).protocol !== 'https:')) { issues.push({ row: rowNumber, message: 'meeting_url must use HTTPS.' }); return []; }
    return [parsed.data];
  });
  return { rows, issues };
}

export async function previewLegacyMigrationAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('academic.write');
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0 || file.size > 1_000_000 || !file.name.toLowerCase().endsWith('.csv')) { await redirectWithActionError(actor.id, migrationPath, 'file', 'migration.preview_rejected'); return; }
  const bytes = Buffer.from(await file.arrayBuffer());
  const fileHash = createHash('sha256').update(bytes).digest('hex');
  const existing = await db.select({ id: legacyMigrationBatches.id }).from(legacyMigrationBatches).where(and(eq(legacyMigrationBatches.createdBy, actor.id), eq(legacyMigrationBatches.fileHash, fileHash))).get();
  if (existing) redirect(`${migrationPath}?batchId=${existing.id}`);
  const preview = previewLegacyCsv(bytes.toString('utf8'));
  const report = { migrated: 0, skipped: 0, errors: preview.issues, preview: { courses: new Set(preview.rows.map((row) => row.legacyCourseId || row.courseTitle)).size, activities: preview.rows.filter((row) => row.activityTitle).length, events: preview.rows.filter((row) => row.eventTitle && row.eventDate).length } };
  const id = generateId();
  await db.insert(legacyMigrationBatches).values({ id, createdBy: actor.id, fileName: file.name, fileHash, rowsJson: JSON.stringify(preview.rows), reportJson: JSON.stringify(report) });
  await logAudit(actor.id, 'migration.previewed', 'legacy_migration_batch', id, { fileName: file.name, rows: preview.rows.length, errors: preview.issues.length });
  redirect(`${migrationPath}?batchId=${id}`);
}

export async function applyLegacyMigrationAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('academic.write');
  const batchId = String(formData.get('batchId') ?? '').trim();
  const batch = await db.select().from(legacyMigrationBatches).where(and(eq(legacyMigrationBatches.id, batchId), eq(legacyMigrationBatches.createdBy, actor.id))).get();
  if (!batch) { await redirectWithActionError(actor.id, migrationPath, 'batch', 'migration.apply_rejected'); return; }
  if (batch.status === 'applied') redirect(`${migrationPath}?batchId=${batch.id}`);
  let rows: z.infer<typeof migrationRowsSchema>;
  let report: { errors?: MigrationIssue[] };
  try { rows = migrationRowsSchema.parse(JSON.parse(batch.rowsJson)); report = JSON.parse(batch.reportJson) as { errors?: MigrationIssue[] }; } catch { await redirectWithActionError(actor.id, migrationPath, 'batch', 'migration.apply_rejected'); return; }
  if (report.errors?.length) redirect(`${migrationPath}?batchId=${batch.id}&error=validation`);
  let migrated = 0;
  await db.transaction(async (transaction) => {
    const courseIds = new Map<string, string>();
    const sectionIds = new Map<string, string>();
    const sectionOrders = new Map<string, number>();
    const activityOrders = new Map<string, number>();
    for (const row of rows) {
      const courseKey = row.legacyCourseId || row.courseTitle.toLowerCase();
      let courseId = courseIds.get(courseKey);
      if (!courseId) {
        courseId = generateId();
        courseIds.set(courseKey, courseId);
        await transaction.insert(courses).values({ id: courseId, code: `MIG-${courseId.slice(0, 12).toUpperCase()}`, title: row.courseTitle, description: `Migrated legacy course${row.legacyCourseId ? ` (${row.legacyCourseId})` : ''}`, createdBy: actor.id, status: 'draft', visible: false });
        await transaction.insert(enrollments).values({ id: generateId(), userId: actor.id, courseId, role: 'teacher', status: 'active', source: 'manual' });
        migrated += 1;
      }
      if (row.activityTitle) {
        const sectionKey = `${courseId}:${row.sectionTitle.toLowerCase()}`;
        let sectionId = sectionIds.get(sectionKey);
        if (!sectionId) {
          sectionId = generateId();
          sectionIds.set(sectionKey, sectionId);
          const sortOrder = sectionOrders.get(courseId) ?? 0;
          sectionOrders.set(courseId, sortOrder + 1);
          await transaction.insert(courseSections).values({ id: sectionId, courseId, title: row.sectionTitle, sortOrder });
        }
        const sortOrder = activityOrders.get(sectionId) ?? 0;
        activityOrders.set(sectionId, sortOrder + 1);
        await transaction.insert(activities).values({ id: generateId(), sectionId, type: row.activityType, title: row.activityTitle, sortOrder });
        migrated += 1;
      }
      if (row.eventTitle && row.eventDate) {
        await transaction.insert(calendarEvents).values({ id: generateId(), courseId, title: row.eventTitle, eventType: 'live_class', eventDate: new Date(row.eventDate), meetingUrl: row.meetingUrl || null, meetingStatus: 'scheduled' });
        migrated += 1;
      }
    }
    await transaction.update(legacyMigrationBatches).set({ status: 'applied', appliedAt: new Date(), reportJson: JSON.stringify({ migrated, skipped: 0, errors: [], reconciled: { sourceRows: rows.length, courses: courseIds.size } }) }).where(and(eq(legacyMigrationBatches.id, batch.id), eq(legacyMigrationBatches.status, 'preview')));
  });
  await logAudit(actor.id, 'migration.applied', 'legacy_migration_batch', batch.id, { migrated, sourceRows: rows.length });
  redirect(`${migrationPath}?batchId=${batch.id}`);
}
