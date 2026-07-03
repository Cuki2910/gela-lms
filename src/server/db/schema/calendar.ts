import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { courses } from "./courses";

export const calendarEvents = sqliteTable("calendar_events", {
  id: text("id").primaryKey(),
  courseId: text("course_id").references(() => courses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  eventType: text("event_type").notNull().default("live_class"), // 'live_class' | 'deadline' | 'holiday'
  eventDate: integer("event_date", { mode: "timestamp" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
