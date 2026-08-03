import 'server-only';

import { and, eq, gte, lte, ne, or, isNull } from 'drizzle-orm';

import { createNotifications } from '@/features/notifications/actions';
import { generateId } from '@/lib/crypto';
import { db } from '@/server/db';
import { assignments } from '@/server/db/schema/assignments';
import { calendarEvents } from '@/server/db/schema/calendar';
import { calendarReminderDeliveries } from '@/server/db/schema/calendar_reminders';
import { enrollments, courseSections } from '@/server/db/schema/courses';
import { activities } from '@/server/db/schema/lessons';
import { quizzes } from '@/server/db/schema/quizzes';
import { users } from '@/server/db/schema/users';
import { formatDateTime } from '@/lib/date-time';
import { parseCalendarReminderOffsets } from '@/features/calendar/reminder-offsets';
import { appSettings } from '@/server/db/schema/operations';

function isActiveEnrollment(now: Date) {
  return and(eq(enrollments.status, 'active'), or(isNull(enrollments.effectiveFrom), lte(enrollments.effectiveFrom, now)), or(isNull(enrollments.effectiveUntil), gte(enrollments.effectiveUntil, now)));
}

async function deliver(sourceType: string, sourceId: string, courseId: string, title: string, at: Date, offsetMinutes: number, now: Date) {
  const windowEnd = new Date(now.getTime() + 16 * 60_000);
  const target = new Date(at.getTime() - offsetMinutes * 60_000);
  if (target < now || target > windowEnd) return 0;
  const recipients = await db.select({ userId: enrollments.userId, locale: users.locale, timezone: users.timezone }).from(enrollments).innerJoin(users, eq(enrollments.userId, users.id)).where(and(eq(enrollments.courseId, courseId), isActiveEnrollment(now))).all();
  let delivered = 0;
  for (const recipient of recipients) {
    const existing = await db.select({ id: calendarReminderDeliveries.id }).from(calendarReminderDeliveries).where(and(eq(calendarReminderDeliveries.sourceType, sourceType), eq(calendarReminderDeliveries.sourceId, sourceId), eq(calendarReminderDeliveries.userId, recipient.userId), eq(calendarReminderDeliveries.offsetMinutes, offsetMinutes))).get();
    if (existing) continue;
    const atText = formatDateTime(at, recipient.locale, recipient.timezone);
    const isEnglish = recipient.locale.startsWith('en');
    await createNotifications([recipient.userId], isEnglish ? 'Calendar reminder' : 'Nhắc lịch học', isEnglish ? `${title} at ${atText}.` : `${title} lúc ${atText}.`, 'calendar');
    await db.insert(calendarReminderDeliveries).values({ id: generateId(), sourceType, sourceId, userId: recipient.userId, offsetMinutes });
    delivered += 1;
  }
  return delivered;
}

export async function dispatchCalendarReminders(now = new Date()) {
  const setting = await db.select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, 'calendar_reminder_offsets')).get();
  const offsets = parseCalendarReminderOffsets(setting?.value);
  const end = new Date(now.getTime() + (Math.max(...offsets) + 16) * 60_000);
  const [events, assignmentDeadlines, quizDeadlines] = await Promise.all([
    db.select({ id: calendarEvents.id, courseId: calendarEvents.courseId, title: calendarEvents.title, at: calendarEvents.eventDate }).from(calendarEvents).where(and(gte(calendarEvents.eventDate, now), lte(calendarEvents.eventDate, end), or(isNull(calendarEvents.meetingStatus), ne(calendarEvents.meetingStatus, 'cancelled')))).all(),
    db.select({ id: assignments.id, courseId: courseSections.courseId, title: activities.title, at: assignments.dueDate }).from(assignments).innerJoin(activities, eq(assignments.activityId, activities.id)).innerJoin(courseSections, eq(activities.sectionId, courseSections.id)).where(and(gte(assignments.dueDate, now), lte(assignments.dueDate, end))).all(),
    db.select({ id: quizzes.id, courseId: courseSections.courseId, title: quizzes.title, at: quizzes.dueDate }).from(quizzes).innerJoin(activities, eq(quizzes.activityId, activities.id)).innerJoin(courseSections, eq(activities.sectionId, courseSections.id)).where(and(gte(quizzes.dueDate, now), lte(quizzes.dueDate, end))).all(),
  ]);
  let delivered = 0;
  for (const item of [...events.map((item) => ({ ...item, type: 'event' })), ...assignmentDeadlines.map((item) => ({ ...item, type: 'assignment' })), ...quizDeadlines.map((item) => ({ ...item, type: 'quiz' }))]) {
    if (!item.courseId || !item.at) continue;
    for (const offset of offsets) delivered += await deliver(item.type, item.id, item.courseId, item.title, item.at, offset, now);
  }
  return { delivered, scanned: events.length + assignmentDeadlines.length + quizDeadlines.length };
}
