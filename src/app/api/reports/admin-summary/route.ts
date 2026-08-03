import { buildAdminSummaryCsv } from '@/features/dashboard/report-export';
import { buildReportPdf, buildReportXlsx } from '@/features/dashboard/report-formats';
import { getAdminDashboard } from '@/features/dashboard/role-queries';
import { logAudit } from '@/server/audit/log';
import { getCurrentUser } from '@/server/auth/session';
import { hasCapability } from '@/server/auth/authorization';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!await hasCapability('report.read')) return Response.json({ error: 'forbidden' }, { status: 403 });
  const summary = await getAdminDashboard();
  const generatedAt = new Date();
  const format = new URL(request.url).searchParams.get('format') ?? 'csv';
  if (!['csv', 'xlsx', 'pdf'].includes(format)) return Response.json({ error: 'invalid_format' }, { status: 400 });

  await logAudit(user.id, 'report.admin_summary_exported', 'report', 'admin-summary', { format });
  const table = { title: 'GELA admin summary', columns: ['Metric', 'Value'], rows: [['Users', summary.totalUsers], ['Active users', summary.activeUsers], ['Courses', summary.totalCourses], ['Submissions', summary.totalSubmissions], ['Completions', summary.totalCompletions], ['Live classes', summary.totalLiveClasses]] };
  const date = generatedAt.toISOString().slice(0, 10);
  if (format === 'xlsx') return new Response(new Uint8Array(await buildReportXlsx(table)), { headers: { 'Content-Disposition': `attachment; filename=gela-admin-summary-${date}.xlsx`, 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Cache-Control': 'no-store' } });
  if (format === 'pdf') return new Response(new Uint8Array(buildReportPdf(table)), { headers: { 'Content-Disposition': `attachment; filename=gela-admin-summary-${date}.pdf`, 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' } });

  return new Response(buildAdminSummaryCsv(summary, generatedAt), {
    headers: {
      'Content-Disposition': `attachment; filename="gela-admin-summary-${generatedAt.toISOString().slice(0, 10)}.csv"`,
      'Content-Type': 'text/csv; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
