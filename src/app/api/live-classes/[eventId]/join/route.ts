import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { requireUser } from '@/server/auth/session';
import { hasCapability } from '@/server/auth/authorization';
import { db } from '@/server/db';
import { calendarEvents } from '@/server/db/schema/calendar';
import { enrollments } from '@/server/db/schema/courses';
import { parentStudentLinks } from '@/server/db/schema/parent_child';
import { activeEnrollmentCondition } from '@/features/courses/enrollment-access';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const user = await requireUser();
  const { eventId } = await params;
  const event = await db.select().from(calendarEvents).where(eq(calendarEvents.id, eventId)).get();
  if (!event?.courseId || event.eventType !== 'live_class' || !event.meetingUrl || !['scheduled', 'started'].includes(event.meetingStatus ?? 'scheduled') || !URL.canParse(event.meetingUrl)) redirect('/calendar');

  const isPrivileged = await hasCapability('live_class.read', event.courseId);
  const directEnrollment = isPrivileged ? true : await db.select({ id: enrollments.id }).from(enrollments).where(and(
    eq(enrollments.userId, user.id),
    eq(enrollments.courseId, event.courseId),
    activeEnrollmentCondition(),
  )).get();
  const parentEnrollment = !isPrivileged && !directEnrollment && await hasCapability('parent.read')
    ? await db.select({ id: parentStudentLinks.id }).from(parentStudentLinks).innerJoin(enrollments, and(
      eq(parentStudentLinks.studentId, enrollments.userId),
      eq(enrollments.courseId, event.courseId),
      activeEnrollmentCondition(),
    )).where(and(
      eq(parentStudentLinks.parentId, user.id),
      eq(parentStudentLinks.approved, true),
      or(isNull(parentStudentLinks.expiresAt), gt(parentStudentLinks.expiresAt, new Date())),
    )).get()
    : null;
  if (!isPrivileged && !directEnrollment && !parentEnrollment) redirect('/calendar');

  const startsAt = event.eventDate.getTime();
  const endsAt = startsAt + (event.meetingDurationMinutes ?? 90) * 60_000;
  const now = Date.now();
  if (now < startsAt) redirect('/calendar');
  if (now > endsAt) {
    await db.update(calendarEvents).set({ meetingStatus: 'ended' }).where(eq(calendarEvents.id, event.id));
    redirect('/calendar');
  }
  if (event.meetingStatus === 'scheduled') await db.update(calendarEvents).set({ meetingStatus: 'started' }).where(eq(calendarEvents.id, event.id));

  const meetingUrl = new URL(event.meetingUrl);
  if (meetingUrl.protocol !== 'https:') redirect('/calendar');
  return Response.redirect(meetingUrl);
}
