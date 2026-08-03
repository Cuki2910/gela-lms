import { getAdminLiveClasses } from '@/features/calendar/admin-queries';
import { buildReportCsv, buildReportPdf, buildReportXlsx } from '@/features/dashboard/report-formats';
import { logAudit } from '@/server/audit/log';
import { getCurrentUser } from '@/server/auth/session';
import { getAccessibleReportCourseIds } from '../_scope';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getCurrentUser(); if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const url = new URL(request.url); const format = url.searchParams.get('format') ?? 'csv'; const courseId = url.searchParams.get('courseId');
  if (!['csv', 'xlsx', 'pdf'].includes(format)) return Response.json({ error: 'invalid_format' }, { status: 400 });
  const allowedCourseIds = await getAccessibleReportCourseIds(courseId);
  if (allowedCourseIds?.length === 0) return Response.json({ error: 'forbidden' }, { status: 403 });
  const report = await getAdminLiveClasses(courseId ?? undefined, allowedCourseIds);
  const table = { title: 'Virtual classes', columns: ['Course', 'Class', 'Date', 'Status', 'Duration', 'Recording'], rows: report.rows.map((row) => [row.courseTitle, row.title, row.eventDate.toISOString(), row.status, row.duration, row.recordingUrl ? 'Yes' : 'No']) };
  await logAudit(user.id, 'report.virtual_classes_exported', 'report', 'virtual-classes', { format, courseId, count: report.total });
  if (format === 'xlsx') return new Response(new Uint8Array(await buildReportXlsx(table)), { headers: { 'Content-Disposition': 'attachment; filename=gela-virtual-classes.xlsx', 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } });
  if (format === 'pdf') return new Response(new Uint8Array(buildReportPdf(table)), { headers: { 'Content-Disposition': 'attachment; filename=gela-virtual-classes.pdf', 'Content-Type': 'application/pdf' } });
  return new Response(buildReportCsv(table), { headers: { 'Content-Disposition': 'attachment; filename=gela-virtual-classes.csv', 'Content-Type': 'text/csv; charset=utf-8' } });
}
