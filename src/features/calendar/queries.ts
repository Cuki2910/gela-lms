import { unstable_cache } from "next/cache";
import { and, desc, eq, isNotNull, isNull, ne, or } from "drizzle-orm";

import { CALENDAR_TAG, userCalendarTag } from "@/features/learning-cache";
import { db } from "@/server/db";
import { calendarEvents } from "@/server/db/schema/calendar";
import { assignments } from '@/server/db/schema/assignments';
import { courses, enrollments, courseSections } from "@/server/db/schema/courses";
import { activities } from '@/server/db/schema/lessons';
import { quizzes } from '@/server/db/schema/quizzes';
import { activeEnrollmentCondition } from '@/features/courses/enrollment-access';

async function getCalendarEventsForUserUncached(userId: string) {
  const [events, assignmentDeadlines, quizDeadlines] = await Promise.all([db
    .select({
      id: calendarEvents.id,
      courseId: calendarEvents.courseId,
      courseTitle: courses.title,
      title: calendarEvents.title,
      description: calendarEvents.description,
      eventType: calendarEvents.eventType,
      eventDate: calendarEvents.eventDate,
      hasMeetingLink: calendarEvents.meetingUrl,
      hasRecording: calendarEvents.recordingUrl,
      meetingStatus: calendarEvents.meetingStatus,
      createdAt: calendarEvents.createdAt,
    })
    .from(calendarEvents)
    .innerJoin(enrollments, eq(calendarEvents.courseId, enrollments.courseId))
    .innerJoin(courses, eq(calendarEvents.courseId, courses.id))
    .where(and(eq(enrollments.userId, userId), activeEnrollmentCondition(), or(isNull(calendarEvents.meetingStatus), ne(calendarEvents.meetingStatus, 'cancelled'))))
    .orderBy(calendarEvents.eventDate)
    .all(), db.select({
      id: assignments.id,
      courseId: courseSections.courseId,
      courseTitle: courses.title,
      title: activities.title,
      description: activities.description,
      eventDate: assignments.dueDate,
      createdAt: activities.id,
    }).from(assignments)
      .innerJoin(activities, eq(assignments.activityId, activities.id))
      .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
      .innerJoin(courses, eq(courseSections.courseId, courses.id))
      .innerJoin(enrollments, eq(courseSections.courseId, enrollments.courseId))
      .where(and(eq(enrollments.userId, userId), activeEnrollmentCondition(), isNotNull(assignments.dueDate)))
      .all(), db.select({
      id: quizzes.id,
      courseId: courseSections.courseId,
      courseTitle: courses.title,
      title: quizzes.title,
      description: quizzes.description,
      eventDate: quizzes.dueDate,
      createdAt: quizzes.createdAt,
    }).from(quizzes)
      .innerJoin(activities, eq(quizzes.activityId, activities.id))
      .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
      .innerJoin(courses, eq(courseSections.courseId, courses.id))
      .innerJoin(enrollments, eq(courseSections.courseId, enrollments.courseId))
      .where(and(eq(enrollments.userId, userId), activeEnrollmentCondition(), isNotNull(quizzes.dueDate)))
      .all()]);
  const deadlines = [...assignmentDeadlines.map((deadline) => ({ id: `assignment:${deadline.id}`, courseId: deadline.courseId, courseTitle: deadline.courseTitle, title: deadline.title, description: deadline.description, eventType: 'deadline', eventDate: deadline.eventDate!, hasMeetingLink: null, hasRecording: null, meetingStatus: null, createdAt: new Date(0) })), ...quizDeadlines.map((deadline) => ({ id: `quiz:${deadline.id}`, courseId: deadline.courseId, courseTitle: deadline.courseTitle, title: deadline.title, description: deadline.description, eventType: 'deadline', eventDate: deadline.eventDate!, hasMeetingLink: null, hasRecording: null, meetingStatus: null, createdAt: deadline.createdAt ?? new Date(0) }))];
  return [...events, ...deadlines].sort((left, right) => left.eventDate.getTime() - right.eventDate.getTime());
}

export async function getCalendarEventsForUser(userId: string) {
  return unstable_cache(
    () => getCalendarEventsForUserUncached(userId),
    [userId],
    { tags: [userCalendarTag(userId), CALENDAR_TAG], revalidate: 60 }
  )();
}

export async function getLiveClassesForCourse(courseId: string) {
  return db.select({ id: calendarEvents.id, title: calendarEvents.title, eventDate: calendarEvents.eventDate, recordingUrl: calendarEvents.recordingUrl, recordingExpiresAt: calendarEvents.recordingExpiresAt }).from(calendarEvents).where(and(eq(calendarEvents.courseId, courseId), eq(calendarEvents.eventType, 'live_class'))).orderBy(desc(calendarEvents.eventDate)).all();
}
