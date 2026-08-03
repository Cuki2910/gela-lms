import { and, eq, gte, inArray, lte } from 'drizzle-orm';
import { buildReportCsv, buildReportPdf, buildReportXlsx } from '@/features/dashboard/report-formats';
import { logAudit } from '@/server/audit/log';
import { getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { attendanceRecords, attendanceSessions } from '@/server/db/schema/attendance';
import { courses } from '@/server/db/schema/courses';
import { users } from '@/server/db/schema/users';
import { getAccessibleReportCourseIds } from '../_scope';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getCurrentUser(); if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const url = new URL(request.url); const format = url.searchParams.get('format') ?? 'csv'; const courseId = url.searchParams.get('courseId'); const from = url.searchParams.get('from'); const to = url.searchParams.get('to');
  if (!['csv', 'xlsx', 'pdf'].includes(format)) return Response.json({ error: 'invalid_format' }, { status: 400 });
  const allowedCourseIds = await getAccessibleReportCourseIds(courseId);
  if (allowedCourseIds?.length === 0) return Response.json({ error: 'forbidden' }, { status: 403 });
  const conditions = [allowedCourseIds ? inArray(attendanceSessions.courseId, allowedCourseIds) : undefined, from ? gte(attendanceSessions.attendanceDate, from) : undefined, to ? lte(attendanceSessions.attendanceDate, to) : undefined].filter(Boolean);
  const rows = await db.select({ course: courses.title, date: attendanceSessions.attendanceDate, student: users.name, email: users.email, status: attendanceRecords.status, sessionStatus: attendanceSessions.status }).from(attendanceRecords).innerJoin(attendanceSessions, eq(attendanceRecords.sessionId, attendanceSessions.id)).innerJoin(courses, eq(attendanceSessions.courseId, courses.id)).innerJoin(users, eq(attendanceRecords.studentId, users.id)).where(and(...conditions)).all();
  const table = { title: 'Attendance', columns: ['Course', 'Date', 'Student', 'Email', 'Attendance', 'Session'], rows: rows.map((row) => [row.course, row.date, row.student, row.email, row.status, row.sessionStatus]) };
  await logAudit(user.id, 'report.attendance_exported', 'report', 'attendance', { format, courseId, from, to, count: rows.length });
  if (format === 'xlsx') return new Response(new Uint8Array(await buildReportXlsx(table)), { headers: { 'Content-Disposition': 'attachment; filename=gela-attendance.xlsx', 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } });
  if (format === 'pdf') return new Response(new Uint8Array(buildReportPdf(table)), { headers: { 'Content-Disposition': 'attachment; filename=gela-attendance.pdf', 'Content-Type': 'application/pdf' } });
  return new Response(buildReportCsv(table), { headers: { 'Content-Disposition': 'attachment; filename=gela-attendance.csv', 'Content-Type': 'text/csv; charset=utf-8' } });
}
