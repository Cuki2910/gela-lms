import { z } from 'zod';

import { getCalendarEventsForUser } from '@/features/calendar/queries';
import { getCurrentUser } from '@/server/auth/session';
import { apiError, enforceApiRateLimit } from '../_shared';

const querySchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50), offset: z.coerce.number().int().min(0).default(0) });
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getCurrentUser(); if (!user) return apiError('unauthorized', 'Authentication required', 401);
  const rateLimit = await enforceApiRateLimit(request, user.id); if (rateLimit.response) return rateLimit.response;
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams)); if (!parsed.success) return apiError('validation_error', 'limit or offset is invalid', 400);
  const events = await getCalendarEventsForUser(user.id); const data = events.slice(parsed.data.offset, parsed.data.offset + parsed.data.limit);
  return Response.json({ data, pagination: { limit: parsed.data.limit, offset: parsed.data.offset, total: events.length } }, { headers: { 'Cache-Control': 'no-store', ...rateLimit.headers } });
}
