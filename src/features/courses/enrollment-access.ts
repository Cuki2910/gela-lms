import { and, eq, gt, isNull, lte, or } from 'drizzle-orm';

import { enrollments } from '@/server/db/schema/courses';

export function activeEnrollmentCondition(now = new Date()) {
  return and(
    eq(enrollments.status, 'active'),
    or(isNull(enrollments.effectiveFrom), lte(enrollments.effectiveFrom, now)),
    or(isNull(enrollments.effectiveUntil), gt(enrollments.effectiveUntil, now)),
  );
}
