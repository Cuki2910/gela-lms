import { eq, inArray } from 'drizzle-orm';
import { buildReportCsv, buildReportPdf, buildReportXlsx } from '@/features/dashboard/report-formats';
import { logAudit } from '@/server/audit/log';
import { getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { courses, enrollments } from '@/server/db/schema/courses';
import { users } from '@/server/db/schema/users';
import { getAccessibleReportCourseIds } from '../_scope';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getCurrentUser(); if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const url = new URL(request.url); const format = url.searchParams.get('format') ?? 'csv'; const courseId = url.searchParams.get('courseId');
  if (!['csv', 'xlsx', 'pdf'].includes(format)) return Response.json({ error: 'invalid_format' }, { status: 400 });
  const allowedCourseIds = await getAccessibleReportCourseIds(courseId);
  if (allowedCourseIds?.length === 0) return Response.json({ error: 'forbidden' }, { status: 403 });
  const rows = await db.select({ course: courses.title, name: users.name, email: users.email, role: enrollments.role, status: enrollments.status, effectiveFrom: enrollments.effectiveFrom, effectiveUntil: enrollments.effectiveUntil }).from(enrollments).innerJoin(courses, eq(enrollments.courseId, courses.id)).innerJoin(users, eq(enrollments.userId, users.id)).where(allowedCourseIds ? inArray(courses.id, allowedCourseIds) : undefined).all();
  const table = { title: 'Courses and users', columns: ['Course', 'Name', 'Email', 'Role', 'Status', 'Effective from', 'Effective until'], rows: rows.map((row) => [row.course, row.name, row.email, row.role, row.status, row.effectiveFrom?.toISOString() ?? '', row.effectiveUntil?.toISOString() ?? '']) };
  await logAudit(user.id, 'report.course_users_exported', 'report', 'course-users', { format, courseId, count: rows.length });
  if (format === 'xlsx') return new Response(new Uint8Array(await buildReportXlsx(table)), { headers: { 'Content-Disposition': 'attachment; filename=gela-course-users.xlsx', 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } });
  if (format === 'pdf') return new Response(new Uint8Array(buildReportPdf(table)), { headers: { 'Content-Disposition': 'attachment; filename=gela-course-users.pdf', 'Content-Type': 'application/pdf' } });
  return new Response(buildReportCsv(table), { headers: { 'Content-Disposition': 'attachment; filename=gela-course-users.csv', 'Content-Type': 'text/csv; charset=utf-8' } });
}
