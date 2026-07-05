import { db } from "@/server/db";

export async function getCalendarEvents() {
  return await db.query.calendarEvents.findMany({
    orderBy: (events, { asc }) => [asc(events.eventDate)],
  });
}
