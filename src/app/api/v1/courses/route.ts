import { z } from 'zod';

import { getAllCourses } from '@/features/courses/queries';
import { hasCapability } from '@/server/auth/authorization';
import { getCurrentUser } from '@/server/auth/session';
import { apiError, enforceApiRateLimit } from '../_shared';

const querySchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50), offset: z.coerce.number().int().min(0).default(0), campusId: z.string().trim().max(64).optional() });

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return apiError('unauthorized', 'Authentication required', 401);
  const rateLimit = await enforceApiRateLimit(request, user.id); if (rateLimit.response) return rateLimit.response;
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return apiError('validation_error', 'Invalid limit, offset, or campusId', 400);
  const courses = await getAllCourses();
  const campusFiltered = parsed.data.campusId ? courses.filter((course) => course.campusId === parsed.data.campusId) : courses;
  const allowed = await Promise.all(campusFiltered.map((course) => hasCapability('course.read', course.id)));
  const scoped = campusFiltered.filter((_, index) => allowed[index]);
  if (campusFiltered.length > 0 && scoped.length === 0) return apiError('forbidden', 'Course scope required', 403);
  const items = scoped.slice(parsed.data.offset, parsed.data.offset + parsed.data.limit).map((course) => ({ id: course.id, code: course.code, title: course.title, description: course.description, status: course.status, campusId: course.campusId, startDate: course.startDate, endDate: course.endDate, createdAt: course.createdAt, updatedAt: course.updatedAt }));
  return Response.json({ data: items, pagination: { limit: parsed.data.limit, offset: parsed.data.offset, total: scoped.length } }, { headers: { 'Cache-Control': 'no-store', ...rateLimit.headers } });
}
