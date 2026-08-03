'use server';

import { redirect } from 'next/navigation';
import { and, eq, lt, ne, or } from 'drizzle-orm';

import { generateId } from '@/lib/crypto';
import { parseDateTimeLocal } from '@/lib/date-time';
import { invalidateUserLearningCache } from '@/features/learning-cache';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { calendarEvents } from '@/server/db/schema/calendar';
import { requireCourseRole } from '@/features/courses/access';
import { getCourseEnrollees } from '@/features/courses/queries';
import { requireCapability } from '@/server/auth/authorization';
import { logAudit } from '@/server/audit/log';
import { redirectWithActionError } from '@/server/audit/action-error';
import { createNotifications } from '@/features/notifications/actions';

import { timeRangesOverlap } from './conflicts';
import { liveClassSchema, timetableEventSchema } from './validators';
import { getVirtualClassProvider } from './provider-queries';

const timetablePath = '/admin/timetable';

type TimetableInput = ReturnType<typeof timetableEventSchema.parse>;

async function findTimetableConflict(input: TimetableInput, excludedEventId?: string) {
  const endsAt = new Date(input.eventDate.getTime() + input.meetingDurationMinutes * 60_000);
  const resourceConditions = [eq(calendarEvents.courseId, input.courseId)];
  if (input.teacherId) resourceConditions.push(eq(calendarEvents.teacherId, input.teacherId));
  if (input.homeroomId) resourceConditions.push(eq(calendarEvents.homeroomId, input.homeroomId));
  if (input.room) resourceConditions.push(eq(calendarEvents.room, input.room));
  const rows = await db.select({ id: calendarEvents.id, eventDate: calendarEvents.eventDate, meetingDurationMinutes: calendarEvents.meetingDurationMinutes }).from(calendarEvents).where(and(lt(calendarEvents.eventDate, endsAt), ne(calendarEvents.meetingStatus, 'cancelled'), excludedEventId ? ne(calendarEvents.id, excludedEventId) : undefined, or(...resourceConditions))).all();
  return rows.find((row) => timeRangesOverlap(input.eventDate, input.meetingDurationMinutes, row.eventDate, row.meetingDurationMinutes)) ?? null;
}

function parseTimetableEvent(formData: FormData, timeZone: string) {
  return timetableEventSchema.safeParse({
    courseId: formData.get('courseId'),
    title: formData.get('title'),
    eventDate: parseDateTimeLocal(String(formData.get('eventDate') ?? ''), timeZone) ?? '',
    meetingDurationMinutes: formData.get('meetingDurationMinutes'),
    teacherId: formData.get('teacherId'),
    homeroomId: formData.get('homeroomId'),
    room: formData.get('room'),
  });
}

async function notifyTimetableChange(courseId: string, title: string, messageText: string) {
  const recipients = (await getCourseEnrollees(courseId)).filter((enrollment) => enrollment.status === 'active').map((enrollment) => enrollment.userId);
  await createNotifications(recipients, title, messageText, 'calendar');
  return recipients.length > 0 ? 'sent' : 'not_required';
}

export async function createTimetableEventAction(formData: FormData) {
  const user = await requireUser();
  const parsed = parseTimetableEvent(formData, user.timezone);
  if (!parsed.success) { await redirectWithActionError(user.id, timetablePath, 'validation', 'timetable.create_rejected'); return; }
  await requireCapability('calendar.write', parsed.data.courseId);
  if (await findTimetableConflict(parsed.data)) { await redirectWithActionError(user.id, timetablePath, 'conflict', 'timetable.create_rejected', { courseId: parsed.data.courseId }); return; }
  const eventId = generateId();
  await db.insert(calendarEvents).values({ id: eventId, ...parsed.data, eventType: 'timetable', meetingStatus: 'scheduled' });
  await logAudit(user.id, 'timetable.created', 'calendar_event', eventId, { courseId: parsed.data.courseId, eventDate: parsed.data.eventDate.toISOString() });
  invalidateUserLearningCache(user.id, ['calendar'], ['calendar']);
  redirect(timetablePath);
}

export async function updateTimetableEventAction(formData: FormData) {
  const user = await requireUser();
  const eventId = String(formData.get('eventId') ?? '').trim();
  const parsed = parseTimetableEvent(formData, user.timezone);
  if (!eventId || !parsed.success) { await redirectWithActionError(user.id, timetablePath, 'validation', 'timetable.update_rejected', { eventId }); return; }
  const changeReason = String(formData.get('changeReason') ?? '').trim().slice(0, 500) || null;
  await requireCapability('calendar.write', parsed.data.courseId);
  const event = await db.select({ id: calendarEvents.id }).from(calendarEvents).where(and(eq(calendarEvents.id, eventId), eq(calendarEvents.eventType, 'timetable'))).get();
  if (!event || await findTimetableConflict(parsed.data, eventId)) { await redirectWithActionError(user.id, timetablePath, 'conflict', 'timetable.update_rejected', { eventId, courseId: parsed.data.courseId }); return; }
  const notificationStatus = await notifyTimetableChange(parsed.data.courseId, 'Lịch học đã thay đổi', `${parsed.data.title}: ${changeReason ?? 'Thời gian hoặc thông tin lớp học đã được cập nhật.'}`);
  await db.update(calendarEvents).set({ ...parsed.data, changeReason, notificationStatus }).where(eq(calendarEvents.id, eventId));
  await logAudit(user.id, 'timetable.updated', 'calendar_event', eventId, { courseId: parsed.data.courseId, eventDate: parsed.data.eventDate.toISOString(), changeReason, notificationStatus });
  invalidateUserLearningCache(user.id, ['calendar'], ['calendar']);
  redirect(timetablePath);
}

export async function deleteTimetableEventAction(formData: FormData) {
  const user = await requireUser();
  const eventId = String(formData.get('eventId') ?? '').trim();
  const changeReason = String(formData.get('changeReason') ?? '').trim().slice(0, 500);
  const event = eventId ? await db.select({ id: calendarEvents.id, courseId: calendarEvents.courseId }).from(calendarEvents).where(and(eq(calendarEvents.id, eventId), eq(calendarEvents.eventType, 'timetable'))).get() : null;
  if (!event?.courseId || !changeReason) { await redirectWithActionError(user.id, timetablePath, 'validation', 'timetable.cancel_rejected', { eventId }); return; }
  await requireCapability('calendar.write', event.courseId);
  const notificationStatus = await notifyTimetableChange(event.courseId, 'Lịch học đã hủy', changeReason);
  await db.update(calendarEvents).set({ meetingStatus: 'cancelled', changeReason, notificationStatus }).where(eq(calendarEvents.id, event.id));
  await logAudit(user.id, 'timetable.cancelled', 'calendar_event', event.id, { courseId: event.courseId, changeReason, notificationStatus });
  invalidateUserLearningCache(user.id, ['calendar'], ['calendar']);
  redirect(timetablePath);
}

export async function createLiveClassAction(formData: FormData) {
  const user = await requireUser();
  const parsed = liveClassSchema.safeParse({
    courseId: formData.get('courseId'),
    title: formData.get('title'),
    meetingUrl: formData.get('meetingUrl'),
    providerId: formData.get('providerId'),
    eventDate: parseDateTimeLocal(String(formData.get('eventDate') ?? ''), user.timezone) ?? '',
    meetingDurationMinutes: formData.get('meetingDurationMinutes'),
  });
  if (!parsed.success || parsed.data.eventDate <= new Date()) redirect(`/courses/${String(formData.get('courseId') ?? '')}`);
  const provider = await getVirtualClassProvider(parsed.data.providerId);
  if (!provider || !parsed.data.meetingUrl.startsWith(provider.joinUrlPrefix)) redirect(`/courses/${parsed.data.courseId}`);

  await requireCourseRole(user.id, parsed.data.courseId, ['teacher'], 'live_class.write');
  await db.insert(calendarEvents).values({
    id: generateId(),
    ...parsed.data,
    eventType: 'live_class',
    meetingStatus: 'scheduled',
    meetingProviderId: provider.id,
  });

  invalidateUserLearningCache(user.id, ['calendar'], ['calendar']);
  redirect(`/courses/${parsed.data.courseId}`);
}

export async function setLiveClassRecordingAction(formData: FormData) {
  const user = await requireUser();
  const eventId = String(formData.get('eventId') ?? '').trim();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const recordingUrl = String(formData.get('recordingUrl') ?? '').trim();
  const expiresValue = String(formData.get('recordingExpiresAt') ?? '').trim();
  if (!eventId || !courseId || !URL.canParse(recordingUrl) || new URL(recordingUrl).protocol !== 'https:') redirect(`/courses/${courseId}`);
  const recordingExpiresAt = expiresValue ? parseDateTimeLocal(expiresValue, user.timezone) : null;
  if (recordingExpiresAt && (Number.isNaN(recordingExpiresAt.getTime()) || recordingExpiresAt <= new Date())) redirect(`/courses/${courseId}`);
  await requireCourseRole(user.id, courseId, ['teacher'], 'live_class.write');
  const event = await db.select({ id: calendarEvents.id }).from(calendarEvents).where(and(eq(calendarEvents.id, eventId), eq(calendarEvents.courseId, courseId), eq(calendarEvents.eventType, 'live_class'))).get();
  if (!event) redirect(`/courses/${courseId}`);
  await db.update(calendarEvents).set({ recordingUrl, recordingExpiresAt }).where(eq(calendarEvents.id, event.id));
  await logAudit(user.id, 'live_class.recording_set', 'calendar_event', event.id, { expiresAt: recordingExpiresAt?.toISOString() ?? null });
  invalidateUserLearningCache(user.id, ['calendar'], ['calendar']);
  redirect(`/courses/${courseId}`);
}
