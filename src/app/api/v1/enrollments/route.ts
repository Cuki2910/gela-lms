import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';

import { hasCapability } from '@/server/auth/authorization';
import { getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { enrollments } from '@/server/db/schema/courses';
import { apiError, enforceApiRateLimit } from '../_shared';

const querySchema = z.object({ courseId: z.string().trim().min(1).max(64), limit: z.coerce.number().int().min(1).max(100).default(50), offset: z.coerce.number().int().min(0).default(0) });
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getCurrentUser(); if (!user) return apiError('unauthorized', 'Authentication required', 401);
  const rateLimit = await enforceApiRateLimit(request, user.id); if (rateLimit.response) return rateLimit.response;
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams)); if (!parsed.success) return apiError('validation_error', 'courseId, limit, or offset is invalid', 400);
  if (!await hasCapability('course.read', parsed.data.courseId)) return apiError('forbidden', 'Course scope required', 403);
  const where = eq(enrollments.courseId, parsed.data.courseId);
  const [data, total] = await Promise.all([db.select({ id: enrollments.id, userId: enrollments.userId, role: enrollments.role, status: enrollments.status, source: enrollments.source, effectiveFrom: enrollments.effectiveFrom, effectiveUntil: enrollments.effectiveUntil, enrolledAt: enrollments.enrolledAt }).from(enrollments).where(where).orderBy(desc(enrollments.enrolledAt)).limit(parsed.data.limit).offset(parsed.data.offset).all(), db.$count(enrollments, where)]);
  return Response.json({ data, pagination: { limit: parsed.data.limit, offset: parsed.data.offset, total } }, { headers: { 'Cache-Control': 'no-store', ...rateLimit.headers } });
}
