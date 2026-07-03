import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { users } from "./users";

export const notifications = sqliteTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  messageText: text("message_text").notNull(),
  isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
  type: text("type").notNull().default("alert"), // 'grade' | 'message' | 'alert'
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
