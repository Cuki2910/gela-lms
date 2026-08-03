import 'server-only';

import { and, asc, desc, eq, gte, inArray, lte } from 'drizzle-orm';
import { db } from '@/server/db';
import { calendarEvents, virtualClassProviders } from '@/server/db/schema/calendar';
import { courses } from '@/server/db/schema/courses';
import { homerooms } from '@/server/db/schema/homerooms';
import { users } from '@/server/db/schema/users';

export async function getAdminLiveClasses(courseId?: string, courseIds?: string[] | null) {
  const rows = await db.select({ id: calendarEvents.id, title: calendarEvents.title, courseTitle: courses.title, eventDate: calendarEvents.eventDate, status: calendarEvents.meetingStatus, duration: calendarEvents.meetingDurationMinutes, recordingUrl: calendarEvents.recordingUrl, meetingError: calendarEvents.meetingError }).from(calendarEvents).innerJoin(courses, eq(calendarEvents.courseId, courses.id)).where(and(eq(calendarEvents.eventType, 'live_class'), courseId ? eq(calendarEvents.courseId, courseId) : courseIds ? inArray(calendarEvents.courseId, courseIds) : undefined)).orderBy(desc(calendarEvents.eventDate)).all();
  return { rows, total: rows.length, started: rows.filter((row) => row.status === 'started').length, ended: rows.filter((row) => row.status === 'ended').length, duration: rows.reduce((sum, row) => sum + (row.duration ?? 0), 0) };
}


export type LiveClassFilters = {
  courseId?: string;
  teacherId?: string;
  providerId?: string;
  from?: Date;
  to?: Date;
};

export async function getLiveClassFilterOptions() {
  const [coursesRows, teacherRows, providerRows] = await Promise.all([
    db.select({ id: courses.id, title: courses.title }).from(courses).orderBy(asc(courses.title)).all(),
    db.select({ id: users.id, name: users.name }).from(users).where(eq(users.roleId, 'teacher')).orderBy(asc(users.name)).all(),
    db.select({ id: virtualClassProviders.id, name: virtualClassProviders.name }).from(virtualClassProviders).orderBy(asc(virtualClassProviders.name)).all(),
  ]);
  return { courses: coursesRows, teachers: teacherRows, providers: providerRows };
}

export async function getFilteredAdminLiveClasses(filters: LiveClassFilters) {
  const rows = await db.select({ id: calendarEvents.id, title: calendarEvents.title, courseTitle: courses.title, eventDate: calendarEvents.eventDate, status: calendarEvents.meetingStatus, duration: calendarEvents.meetingDurationMinutes, recordingUrl: calendarEvents.recordingUrl, meetingError: calendarEvents.meetingError, teacherName: users.name, providerName: virtualClassProviders.name }).from(calendarEvents).innerJoin(courses, eq(calendarEvents.courseId, courses.id)).leftJoin(users, eq(calendarEvents.teacherId, users.id)).leftJoin(virtualClassProviders, eq(calendarEvents.meetingProviderId, virtualClassProviders.id)).where(and(eq(calendarEvents.eventType, 'live_class'), filters.courseId ? eq(calendarEvents.courseId, filters.courseId) : undefined, filters.teacherId ? eq(calendarEvents.teacherId, filters.teacherId) : undefined, filters.providerId ? eq(calendarEvents.meetingProviderId, filters.providerId) : undefined, filters.from ? gte(calendarEvents.eventDate, filters.from) : undefined, filters.to ? lte(calendarEvents.eventDate, filters.to) : undefined)).orderBy(desc(calendarEvents.eventDate)).all();
  return { rows, total: rows.length, started: rows.filter((row) => row.status === 'started').length, ended: rows.filter((row) => row.status === 'ended').length, duration: rows.reduce((sum, row) => sum + (row.duration ?? 0), 0) };
}

export function getTimetableEvents() {
  return db.select({ id: calendarEvents.id, title: calendarEvents.title, courseId: calendarEvents.courseId, courseTitle: courses.title, teacherId: calendarEvents.teacherId, teacherName: users.name, homeroomId: calendarEvents.homeroomId, homeroomName: homerooms.name, room: calendarEvents.room, eventDate: calendarEvents.eventDate, meetingDurationMinutes: calendarEvents.meetingDurationMinutes }).from(calendarEvents).innerJoin(courses, eq(calendarEvents.courseId, courses.id)).leftJoin(users, eq(calendarEvents.teacherId, users.id)).leftJoin(homerooms, eq(calendarEvents.homeroomId, homerooms.id)).where(eq(calendarEvents.eventType, 'timetable')).orderBy(asc(calendarEvents.eventDate)).all();
}

export function getTimetableTeachers() {
  return db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(and(eq(users.roleId, 'teacher'), eq(users.status, 'active'))).orderBy(asc(users.name)).all();
}
