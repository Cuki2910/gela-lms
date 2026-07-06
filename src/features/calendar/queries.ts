import { unstable_cache } from "next/cache";
import { and, eq } from "drizzle-orm";

import { CALENDAR_TAG, userCalendarTag } from "@/features/learning-cache";
import { db } from "@/server/db";
import { calendarEvents } from "@/server/db/schema/calendar";
import { enrollments } from "@/server/db/schema/courses";

async function getCalendarEventsForUserUncached(userId: string) {
  return db
    .select({
      id: calendarEvents.id,
      courseId: calendarEvents.courseId,
      title: calendarEvents.title,
      description: calendarEvents.description,
      eventType: calendarEvents.eventType,
      eventDate: calendarEvents.eventDate,
      createdAt: calendarEvents.createdAt,
    })
    .from(calendarEvents)
    .innerJoin(enrollments, eq(calendarEvents.courseId, enrollments.courseId))
    .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "active")))
    .orderBy(calendarEvents.eventDate)
    .all();
}

export async function getCalendarEventsForUser(userId: string) {
  return unstable_cache(
    () => getCalendarEventsForUserUncached(userId),
    [userId],
    { tags: [userCalendarTag(userId), CALENDAR_TAG], revalidate: 60 }
  )();
}
