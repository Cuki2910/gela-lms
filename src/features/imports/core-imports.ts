'use server';

import { createHash } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { generateId } from '@/lib/crypto';
import { logAudit } from '@/server/audit/log';
import { redirectWithActionError } from '@/server/audit/action-error';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { academicUnits } from '@/server/db/schema/academic_units';
import { assignments, submissions } from '@/server/db/schema/assignments';
import { homerooms } from '@/server/db/schema/homerooms';
import { activities } from '@/server/db/schema/lessons';
import { courseGroupMembers, courseGroups, courses, enrollments } from '@/server/db/schema/courses';
import { coreImportBatches } from '@/server/db/schema/core_imports';
import { users } from '@/server/db/schema/users';
import { invalidateUserLearningCache } from '@/features/learning-cache';

const path = '/admin/imports';
const definitions = {
  classes: { capability: 'academic.write', required: ['campusCode', 'name'] },
  courses: { capability: 'course.create', required: ['title'] },
  enrollments: { capability: 'course.write', required: ['courseId', 'email'] },
  groups: { capability: 'course.write', required: ['courseId', 'groupName', 'email'] },
  grades: { capability: 'grade.write', required: ['activityId', 'email', 'score'] },
} as const;
type CoreImportKind = keyof typeof definitions;
type Row = Record<string, string>;

function parseCsv(input: string) {
  const rows: string[][] = [[]]; let cell = ''; let quoted = false;
  for (let index = 0; index < input.length; index += 1) { const char = input[index]; if (char === '"') { if (quoted && input[index + 1] === '"') { cell += char; index += 1; } else quoted = !quoted; } else if (char === ',' && !quoted) { rows.at(-1)?.push(cell); cell = ''; } else if ((char === '\n' || char === '\r') && !quoted) { if (char === '\r' && input[index + 1] === '\n') index += 1; rows.at(-1)?.push(cell); rows.push([]); cell = ''; } else cell += char; }
  if (quoted) throw new Error('Unclosed quoted field'); rows.at(-1)?.push(cell); return rows.filter((row) => row.some((value) => value.trim()));
}

function parseRows(input: string, kind: CoreImportKind) {
  const [header = [], ...data] = parseCsv(input);
  const columns = header.map((value) => value.replace(/^\uFEFF/, '').trim());
  if (definitions[kind].required.some((column) => !columns.includes(column))) return { rows: [] as Row[], issues: [{ row: 1, message: `Missing required headers: ${definitions[kind].required.join(',')}` }] };
  const rows: Row[] = []; const issues: Array<{ row: number; message: string }> = [];
  data.forEach((values, index) => { const row = Object.fromEntries(columns.map((column, columnIndex) => [column, values[columnIndex]?.trim() ?? ''])); const missing = definitions[kind].required.filter((column) => !row[column]); if (missing.length) issues.push({ row: index + 2, message: `Missing: ${missing.join(',')}` }); else rows.push(row); });
  return { rows, issues };
}

async function validateRow(kind: CoreImportKind, row: Row) {
  if (kind === 'classes') { const campus = await db.select({ id: academicUnits.id }).from(academicUnits).where(eq(academicUnits.code, row.campusCode)).get(); if (!campus) return `Unknown campus: ${row.campusCode}`; if (row.teacherEmail) { const teacher = await db.select({ roleId: users.roleId }).from(users).where(eq(users.email, row.teacherEmail.toLowerCase())).get(); if (!teacher || teacher.roleId !== 'teacher') return `Unknown teacher: ${row.teacherEmail}`; } }
  if (kind === 'courses' && row.campusId && !await db.select({ id: academicUnits.id }).from(academicUnits).where(eq(academicUnits.id, row.campusId)).get()) return `Unknown campus: ${row.campusId}`;
  if (kind === 'enrollments' || kind === 'groups') { if (!await db.select({ id: courses.id }).from(courses).where(eq(courses.id, row.courseId)).get()) return `Unknown course: ${row.courseId}`; if (!await db.select({ id: users.id }).from(users).where(eq(users.email, row.email.toLowerCase())).get()) return `Unknown user: ${row.email}`; }
  if (kind === 'grades') {
    const activity = await db.select({ type: activities.type }).from(activities).where(eq(activities.id, row.activityId)).get();
    if (!activity) return `Unknown activity: ${row.activityId}`;
    if (activity.type !== 'assignment') return `Grade imports only support assignments: ${row.activityId}`;
    const assignment = await db.select({ maxGrade: assignments.maxGrade }).from(assignments).where(eq(assignments.activityId, row.activityId)).get();
    if (!assignment) return `Missing assignment for activity: ${row.activityId}`;
    if (!await db.select({ id: users.id }).from(users).where(eq(users.email, row.email.toLowerCase())).get()) return `Unknown user: ${row.email}`;
    const score = Number(row.score);
    const maxGrade = assignment.maxGrade ?? 100;
    if (!Number.isFinite(score) || score < 0 || score > maxGrade) return `Score must be 0-${maxGrade}`;
  }
  return null;
}

export async function getCoreImportBatch(id: string, createdBy: string) { return db.select().from(coreImportBatches).where(and(eq(coreImportBatches.id, id), eq(coreImportBatches.createdBy, createdBy))).get(); }

export async function previewCoreImportAction(formData: FormData) {
  const actor = await requireUser(); const kind = String(formData.get('kind') ?? '') as CoreImportKind; const definition = definitions[kind]; const file = formData.get('file');
  if (!definition || !(file instanceof File) || file.size > 1_000_000 || !file.name.toLowerCase().endsWith('.csv')) { await redirectWithActionError(actor.id, path, 'import', 'core_import.preview_rejected'); return; }
  await requireCapability(definition.capability); const raw = await file.text(); const idempotencyKey = String(formData.get('idempotencyKey') ?? '').trim() || generateId(); const existing = await db.select({ id: coreImportBatches.id }).from(coreImportBatches).where(and(eq(coreImportBatches.createdBy, actor.id), eq(coreImportBatches.kind, kind), eq(coreImportBatches.idempotencyKey, idempotencyKey))).get(); if (existing) redirect(`${path}?batchId=${existing.id}`);
  let preview: ReturnType<typeof parseRows>; try { preview = parseRows(raw, kind); } catch { await redirectWithActionError(actor.id, path, 'import', 'core_import.preview_rejected'); return; }
  for (let index = 0; index < preview.rows.length; index += 1) { const issue = await validateRow(kind, preview.rows[index]); if (issue) preview.issues.push({ row: index + 2, message: issue }); }
  const id = generateId(); await db.insert(coreImportBatches).values({ id, kind, createdBy: actor.id, idempotencyKey, fileHash: createHash('sha256').update(raw).digest('hex'), rowsJson: JSON.stringify(preview.rows), issuesJson: JSON.stringify(preview.issues), reportJson: JSON.stringify({ validRows: preview.rows.length, issues: preview.issues.length, dryRun: true }) }); redirect(`${path}?batchId=${id}`);
}

export async function applyCoreImportAction(formData: FormData) {
  const actor = await requireUser(); const batchId = String(formData.get('batchId') ?? ''); const batch = await getCoreImportBatch(batchId, actor.id); const kind = batch?.kind as CoreImportKind; const definition = definitions[kind];
  if (!batch || !definition || batch.status !== 'preview' || JSON.parse(batch.issuesJson).length) { await redirectWithActionError(actor.id, path, 'import', 'core_import.apply_rejected'); return; } await requireCapability(definition.capability); const rows = JSON.parse(batch.rowsJson) as Row[]; let applied = 0; let skipped = 0;
  await db.transaction(async (transaction) => { for (const row of rows) {
    if (kind === 'classes') { const campus = await transaction.select({ id: academicUnits.id }).from(academicUnits).where(eq(academicUnits.code, row.campusCode)).get(); const teacher = row.teacherEmail ? await transaction.select({ id: users.id }).from(users).where(eq(users.email, row.teacherEmail.toLowerCase())).get() : null; const existing = campus ? await transaction.select({ id: homerooms.id }).from(homerooms).where(and(eq(homerooms.campusId, campus.id), eq(homerooms.name, row.name))).get() : null; if (!campus || existing) { skipped += 1; continue; } await transaction.insert(homerooms).values({ id: generateId(), campusId: campus.id, name: row.name, capacity: Number(row.capacity) || 30, teacherId: teacher?.id ?? null }); }
    if (kind === 'courses') { const existing = await transaction.select({ id: courses.id }).from(courses).where(eq(courses.title, row.title)).get(); if (existing) { skipped += 1; continue; } await transaction.insert(courses).values({ id: generateId(), code: `IMPORT-${generateId().slice(0, 12).toUpperCase()}`, title: row.title, description: row.description || null, campusId: row.campusId || null, createdBy: actor.id, status: 'draft', visible: false }); }
    if (kind === 'enrollments') { const user = await transaction.select({ id: users.id }).from(users).where(eq(users.email, row.email.toLowerCase())).get(); const existing = user ? await transaction.select({ id: enrollments.id }).from(enrollments).where(and(eq(enrollments.courseId, row.courseId), eq(enrollments.userId, user.id), eq(enrollments.role, row.role || 'student'))).get() : null; if (!user) { skipped += 1; continue; } if (existing) await transaction.update(enrollments).set({ status: row.status || 'active', effectiveFrom: row.effectiveFrom ? new Date(row.effectiveFrom) : null, effectiveUntil: row.effectiveUntil ? new Date(row.effectiveUntil) : null }).where(eq(enrollments.id, existing.id)); else await transaction.insert(enrollments).values({ id: generateId(), courseId: row.courseId, userId: user.id, role: row.role || 'student', status: row.status || 'active', source: 'csv', effectiveFrom: row.effectiveFrom ? new Date(row.effectiveFrom) : null, effectiveUntil: row.effectiveUntil ? new Date(row.effectiveUntil) : null }); }
    if (kind === 'groups') { const user = await transaction.select({ id: users.id }).from(users).where(eq(users.email, row.email.toLowerCase())).get(); let group = await transaction.select({ id: courseGroups.id }).from(courseGroups).where(and(eq(courseGroups.courseId, row.courseId), eq(courseGroups.name, row.groupName))).get(); if (!user) { skipped += 1; continue; } if (!group) { group = { id: generateId() }; await transaction.insert(courseGroups).values({ id: group.id, courseId: row.courseId, name: row.groupName }); } const member = await transaction.select({ id: courseGroupMembers.id }).from(courseGroupMembers).where(and(eq(courseGroupMembers.groupId, group.id), eq(courseGroupMembers.userId, user.id))).get(); if (member) { skipped += 1; continue; } await transaction.insert(courseGroupMembers).values({ id: generateId(), groupId: group.id, userId: user.id }); }
    if (kind === 'grades') {
      const user = await transaction.select({ id: users.id }).from(users).where(eq(users.email, row.email.toLowerCase())).get();
      const assignment = await transaction
        .select({ id: assignments.id })
        .from(assignments)
        .innerJoin(activities, eq(assignments.activityId, activities.id))
        .where(and(eq(assignments.activityId, row.activityId), eq(activities.type, 'assignment')))
        .get();
      if (!user || !assignment) { skipped += 1; continue; }
      const submission = await transaction.select({ id: submissions.id }).from(submissions).where(and(eq(submissions.assignmentId, assignment.id), eq(submissions.userId, user.id))).get();
      const grade = { status: 'graded' as const, grade: Number(row.score), feedback: row.feedback || null, gradedBy: actor.id, gradedAt: new Date() };
      if (submission) await transaction.update(submissions).set(grade).where(eq(submissions.id, submission.id));
      else await transaction.insert(submissions).values({ id: generateId(), assignmentId: assignment.id, userId: user.id, ...grade });
    }
    applied += 1;
  } await transaction.update(coreImportBatches).set({ status: 'applied', appliedAt: new Date(), reportJson: JSON.stringify({ applied, skipped, dryRun: false }) }).where(eq(coreImportBatches.id, batch.id)); });
  await logAudit(actor.id, 'core_import.applied', 'core_import_batch', batch.id, { kind, applied, skipped });
  if (kind === 'grades') invalidateUserLearningCache(actor.id, [], ['grades']);
  redirect(`${path}?batchId=${batch.id}`);
}
