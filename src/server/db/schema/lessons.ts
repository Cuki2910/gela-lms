import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { users } from "./users";
import { courseSections } from "./courses";

export const activities = sqliteTable("activities", {
  id: text("id").primaryKey(),
  sectionId: text("section_id").notNull().references(() => courseSections.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'lesson' | 'quiz' | 'assignment'
  title: text("title").notNull(),
  description: text("description"),
  sortOrder: integer("sort_order").default(0),
  visible: integer("visible", { mode: "boolean" }).default(true),
});

export const lessons = sqliteTable("lessons", {
  id: text("id").primaryKey(),
  activityId: text("activity_id").notNull().references(() => activities.id, { onDelete: "cascade" }),
  contentHtml: text("content_html"),
  videoUrl: text("video_url"),
  videoDuration: integer("video_duration"), // seconds
  estimatedTime: integer("estimated_time"), // minutes
});

export const activityCompletion = sqliteTable("activity_completion", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  activityId: text("activity_id").notNull().references(() => activities.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("complete"), // 'incomplete' | 'complete'
  completedAt: integer("completed_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
