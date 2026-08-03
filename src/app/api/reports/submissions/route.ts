import { eq, inArray } from 'drizzle-orm';
import { buildReportCsv, buildReportPdf, buildReportXlsx } from '@/features/dashboard/report-formats';
import { logAudit } from '@/server/audit/log';
import { getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { assignments, submissions } from '@/server/db/schema/assignments';
import { courses, courseSections } from '@/server/db/schema/courses';
import { activities } from '@/server/db/schema/lessons';
import { users } from '@/server/db/schema/users';
import { getAccessibleReportCourseIds } from '../_scope';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getCurrentUser(); if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const url = new URL(request.url); const format = url.searchParams.get('format') ?? 'csv'; const courseId = url.searchParams.get('courseId');
  if (!['csv', 'xlsx', 'pdf'].includes(format)) return Response.json({ error: 'invalid_format' }, { status: 400 });
  const allowedCourseIds = await getAccessibleReportCourseIds(courseId);
  if (allowedCourseIds?.length === 0) return Response.json({ error: 'forbidden' }, { status: 403 });
  const rows = await db.select({ course: courses.title, activity: activities.title, student: users.name, email: users.email, status: submissions.status, grade: submissions.grade, submittedAt: submissions.submittedAt }).from(submissions).innerJoin(assignments, eq(submissions.assignmentId, assignments.id)).innerJoin(activities, eq(assignments.activityId, activities.id)).innerJoin(courseSections, eq(activities.sectionId, courseSections.id)).innerJoin(courses, eq(courseSections.courseId, courses.id)).innerJoin(users, eq(submissions.userId, users.id)).where(allowedCourseIds ? inArray(courses.id, allowedCourseIds) : undefined).all();
  const table = { title: 'Submissions', columns: ['Course', 'Activity', 'Student', 'Email', 'Status', 'Grade', 'Submitted'], rows: rows.map((row) => [row.course, row.activity, row.student, row.email, row.status, row.grade, row.submittedAt?.toISOString() ?? '']) };
  await logAudit(user.id, 'report.submissions_exported', 'report', 'submissions', { format, courseId, count: rows.length });
  if (format === 'xlsx') return new Response(new Uint8Array(await buildReportXlsx(table)), { headers: { 'Content-Disposition': 'attachment; filename=gela-submissions.xlsx', 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } });
  if (format === 'pdf') return new Response(new Uint8Array(buildReportPdf(table)), { headers: { 'Content-Disposition': 'attachment; filename=gela-submissions.pdf', 'Content-Type': 'application/pdf' } });
  return new Response(buildReportCsv(table), { headers: { 'Content-Disposition': 'attachment; filename=gela-submissions.csv', 'Content-Type': 'text/csv; charset=utf-8' } });
}
