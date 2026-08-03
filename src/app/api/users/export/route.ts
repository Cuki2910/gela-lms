import { getUsers } from '@/features/users/queries';
import { hasScopedCapability } from '@/server/auth/authorization';
import { getCurrentUser } from '@/server/auth/session';
import { logAudit } from '@/server/audit/log';

export const dynamic = 'force-dynamic';

const columns = {
  name: { label: 'name', value: (row: Awaited<ReturnType<typeof getUsers>>[number]) => row.name },
  email: { label: 'email', value: (row: Awaited<ReturnType<typeof getUsers>>[number]) => row.email },
  role: { label: 'role', value: (row: Awaited<ReturnType<typeof getUsers>>[number]) => row.roleId },
  status: { label: 'status', value: (row: Awaited<ReturnType<typeof getUsers>>[number]) => row.status },
  phone: { label: 'phone', value: (row: Awaited<ReturnType<typeof getUsers>>[number]) => row.phone },
  studentCode: { label: 'studentCode', value: (row: Awaited<ReturnType<typeof getUsers>>[number]) => row.studentCode },
  teacherCode: { label: 'teacherCode', value: (row: Awaited<ReturnType<typeof getUsers>>[number]) => row.teacherCode },
  campusId: { label: 'campusId', value: (row: Awaited<ReturnType<typeof getUsers>>[number]) => row.campusId },
} as const;

type ColumnName = keyof typeof columns;

export async function GET(request: Request) {
  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const url = new URL(request.url);
  const roleId = url.searchParams.get('role')?.trim() || undefined;
  const requestedStatus = url.searchParams.get('status')?.trim() || undefined;
  const status = requestedStatus && ['active', 'pending', 'suspended', 'archived', 'graduated', 'left'].includes(requestedStatus)
    ? requestedStatus as 'active' | 'pending' | 'suspended' | 'archived' | 'graduated' | 'left'
    : undefined;
  const selected = url.searchParams.getAll('columns').filter((column): column is ColumnName => column in columns);
  const selectedColumns = selected.length ? [...new Set(selected)] : ['name', 'email', 'role', 'status'] as ColumnName[];
  const rows = await getUsers({ roleId, status });
  if (rows.length === 0 && !await hasScopedCapability('user.read')) return Response.json({ error: 'forbidden' }, { status: 403 });
  const body = [
    selectedColumns.map((column) => columns[column].label).join(','),
    ...rows.map((row) => selectedColumns.map((column) => JSON.stringify(columns[column].value(row) ?? '')).join(',')),
  ].join('\n');
  await logAudit(actor.id, 'user.exported', 'user', 'all', { format: 'csv', count: rows.length, roleId, status, columns: selectedColumns });
  return new Response(body, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename=users.csv', 'Cache-Control': 'no-store' } });
}
