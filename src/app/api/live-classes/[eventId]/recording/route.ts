import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { hasCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { calendarEvents } from '@/server/db/schema/calendar';
import { enrollments } from '@/server/db/schema/courses';
import { parentStudentLinks } from '@/server/db/schema/parent_child';
import { activeEnrollmentCondition } from '@/features/courses/enrollment-access';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const user = await requireUser(); const { eventId } = await params;
  const event = await db.select().from(calendarEvents).where(eq(calendarEvents.id, eventId)).get();
  if (!event?.courseId || !event.recordingUrl || !URL.canParse(event.recordingUrl) || (event.recordingExpiresAt && event.recordingExpiresAt <= new Date())) redirect('/calendar');
  const privileged = await hasCapability('live_class.read', event.courseId);
  const enrolled = privileged ? true : Boolean(await db.select({ id: enrollments.id }).from(enrollments).where(and(eq(enrollments.userId, user.id), eq(enrollments.courseId, event.courseId), activeEnrollmentCondition())).get());
  const parent = !privileged && !enrolled && await hasCapability('parent.read') ? Boolean(await db.select({ id: parentStudentLinks.id }).from(parentStudentLinks).innerJoin(enrollments, and(eq(parentStudentLinks.studentId, enrollments.userId), eq(enrollments.courseId, event.courseId), activeEnrollmentCondition())).where(and(eq(parentStudentLinks.parentId, user.id), eq(parentStudentLinks.approved, true), or(isNull(parentStudentLinks.expiresAt), gt(parentStudentLinks.expiresAt, new Date())))).get()) : false;
  if (!privileged && !enrolled && !parent) redirect('/calendar');
  const url = new URL(event.recordingUrl); if (url.protocol !== 'https:') redirect('/calendar');
  return Response.redirect(url);
}
