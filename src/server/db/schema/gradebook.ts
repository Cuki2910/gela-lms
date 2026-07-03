import { sqliteTable, text, real, integer } from "drizzle-orm/sqlite-core";
import { users } from "./users";
import { courses } from "./courses";
import { activities } from "./lessons";

export const gradeCategories = sqliteTable("grade_categories", {
  id: text("id").primaryKey(),
  courseId: text("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  name: text("name").notNull(), // e.g. 'Quizzes', 'Assignments'
  weight: real("weight").notNull().default(50.0), // weight in percentage, e.g. 40.0 means 40%
});

export const gradeItems = sqliteTable("grade_items", {
  id: text("id").primaryKey(),
  courseId: text("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  categoryId: text("category_id").references(() => gradeCategories.id, { onDelete: "set null" }),
  activityId: text("activity_id").references(() => activities.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  maxGrade: real("max_grade").default(100.0),
});

export const grades = sqliteTable("grades", {
  id: text("id").primaryKey(),
  gradeItemId: text("grade_item_id").notNull().references(() => gradeItems.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  grade: real("grade").notNull(),
  feedback: text("feedback"),
  gradedBy: text("graded_by").references(() => users.id, { onDelete: "set null" }),
  gradedAt: integer("graded_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
