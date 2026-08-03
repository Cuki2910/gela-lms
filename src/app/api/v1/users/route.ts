import { z } from 'zod';

import { getUsers } from '@/features/users/queries';
import { hasScopedCapability } from '@/server/auth/authorization';
import { getCurrentUser } from '@/server/auth/session';
import { apiError, enforceApiRateLimit } from '../_shared';

const querySchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50), offset: z.coerce.number().int().min(0).default(0) });

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return apiError('unauthorized', 'Authentication required', 401);
  const rateLimit = await enforceApiRateLimit(request, user.id); if (rateLimit.response) return rateLimit.response;
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return apiError('validation_error', 'Invalid limit or offset', 400);
  const scoped = await getUsers();
  if (scoped.length === 0 && !await hasScopedCapability('user.read')) return apiError('forbidden', 'User scope required', 403);
  const items = scoped.slice(parsed.data.offset, parsed.data.offset + parsed.data.limit).map(({ id, name, email, roleId, status, studentCode, teacherCode, createdAt }) => ({ id, name, email, roleId, status, studentCode, teacherCode, createdAt }));
  const total = scoped.length;
  return Response.json({ data: items, pagination: { limit: parsed.data.limit, offset: parsed.data.offset, total } }, { headers: { 'Cache-Control': 'no-store', ...rateLimit.headers } });
}
