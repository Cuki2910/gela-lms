import { getAuditEvents } from '@/features/audit/queries';
import { buildReportCsv } from '@/features/dashboard/report-formats';
import { logAudit } from '@/server/audit/log';
import { getCurrentUser } from '@/server/auth/session';
import { hasCapability } from '@/server/auth/authorization';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const filterSchema = z.object({
  action: z.string().trim().max(100).optional(),
  actorId: z.string().trim().max(100).optional(),
  entityType: z.string().trim().max(100).optional(),
  entityId: z.string().trim().max(100).optional(),
  ipAddress: z.string().trim().max(100).optional(),
  result: z.enum(['success', 'failure']).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!await hasCapability('audit.read')) return Response.json({ error: 'forbidden' }, { status: 403 });
  const parsed = filterSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return Response.json({ error: 'validation_error' }, { status: 400 });
  const filters = parsed.data;
  const events = await getAuditEvents({ ...filters, from: filters.from ? new Date(`${filters.from}T00:00:00.000Z`) : undefined, to: filters.to ? new Date(`${filters.to}T23:59:59.999Z`) : undefined });
  await logAudit(user.id, 'audit.exported', 'audit_log', 'filtered', { count: events.length, watermark: 'CONFIDENTIAL' });
  const csv = buildReportCsv({ title: 'CONFIDENTIAL audit export', columns: ['Watermark', 'Time', 'Actor', 'Action', 'Object', 'IP', 'Result'], rows: events.map((event) => ['CONFIDENTIAL', event.createdAt?.toISOString() ?? '', event.actorEmail ?? event.actorId ?? 'system', event.action, `${event.entityType}:${event.entityId}`, event.ipAddress, event.result]) });
  return new Response(csv, { headers: { 'Content-Disposition': 'attachment; filename=gela-audit-export.csv', 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store' } });
}
