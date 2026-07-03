import { sqliteTable, text } from "drizzle-orm/sqlite-core";

export const roles = sqliteTable("roles", {
  id: text("id").primaryKey(), // 'admin' | 'teacher' | 'student' | 'parent'
  name: text("name").notNull(),
  description: text("description"),
});
