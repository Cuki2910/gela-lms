import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { users } from "./users";

export const parentStudentLinks = sqliteTable("parent_student_links", {
  id: text("id").primaryKey(),
  parentId: text("parent_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  studentId: text("student_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  relationship: text("relationship").notNull().default("guardian"), // 'father' | 'mother' | 'guardian'
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
