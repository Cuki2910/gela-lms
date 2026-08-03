import { eq } from 'drizzle-orm';

import { db } from '@/server/db';
import { apiRateLimits } from '@/server/db/schema/api_rate_limits';

const windowMs = 60_000;
const limit = 120;

export function apiError(code: string, message: string, status: number) {
  return Response.json({ error: { code, message } }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function enforceApiRateLimit(request: Request, userId: string) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  const key = `${userId}:${ip}`;
  const now = new Date();
  const current = await db.select().from(apiRateLimits).where(eq(apiRateLimits.key, key)).get();
  let count = 1;
  let resetAt = new Date(now.getTime() + windowMs);
  if (!current) await db.insert(apiRateLimits).values({ key, windowStartedAt: now, count, updatedAt: now });
  else if (now.getTime() - current.windowStartedAt.getTime() >= windowMs) await db.update(apiRateLimits).set({ windowStartedAt: now, count, updatedAt: now }).where(eq(apiRateLimits.key, key));
  else { count = current.count + 1; resetAt = new Date(current.windowStartedAt.getTime() + windowMs); await db.update(apiRateLimits).set({ count, updatedAt: now }).where(eq(apiRateLimits.key, key)); }
  const headers = { 'X-RateLimit-Limit': String(limit), 'X-RateLimit-Remaining': String(Math.max(0, limit - count)), 'X-RateLimit-Reset': String(Math.ceil(resetAt.getTime() / 1000)) };
  if (count > limit) return { headers, response: Response.json({ error: { code: 'rate_limited', message: 'Too many requests' } }, { status: 429, headers: { ...headers, 'Retry-After': String(Math.max(1, Math.ceil((resetAt.getTime() - now.getTime()) / 1000))) } }) };
  return { headers, response: null };
}
