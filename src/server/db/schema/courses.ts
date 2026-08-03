import { sqliteTable, text, integer, uniqueIndex } from "drizzle-orm/sqlite-core";
import { academicUnits } from './academic_units';
import { users } from "./users";

export const courses = sqliteTable("courses", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  code: text("code"),
  description: text("description"),
  coverImageUrl: text("cover_image_url"),
  visible: integer("visible", { mode: "boolean" }).default(true),
  status: text('status', { enum: ['draft', 'published', 'hidden', 'archived'] }).notNull().default('published'),
  groupMode: text('group_mode', { enum: ['none', 'separate', 'visible'] }).notNull().default('none'),
  startDate: integer("start_date", { mode: "timestamp" }),
  endDate: integer("end_date", { mode: "timestamp" }),
  campusId: text('campus_id').references(() => academicUnits.id),
  createdBy: text("created_by").references(() => users.id),
  archivedAt: integer('archived_at', { mode: 'timestamp' }),
  archivedBy: text('archived_by').references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
}, (table) => [uniqueIndex('courses_code_unique').on(table.code)]);

export const courseSections = sqliteTable("course_sections", {
  id: text("id").primaryKey(),
  courseId: text("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  summary: text("summary"),
  sortOrder: integer("sort_order").default(0),
  visible: integer('visible', { mode: 'boolean' }).notNull().default(true),
});

export const enrollments = sqliteTable("enrollments", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  courseId: text("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("student"), // 'student' | 'teacher'
  status: text("status").notNull().default("active"), // 'pending' | 'active' | 'suspended' | 'ended' | 'cancelled'
  source: text('source').notNull().default('manual'), // 'manual' | 'cohort' | 'csv' | 'api' | 'self'
  cohortId: text('cohort_id'),
  effectiveFrom: integer('effective_from', { mode: 'timestamp' }),
  effectiveUntil: integer('effective_until', { mode: 'timestamp' }),
  endedAt: integer('ended_at', { mode: 'timestamp' }),
  enrolledAt: integer("enrolled_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const courseGroups = sqliteTable('course_groups', {
  id: text('id').primaryKey(),
  courseId: text('course_id').notNull().references(() => courses.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const courseGroupMembers = sqliteTable('course_group_members', {
  id: text('id').primaryKey(),
  groupId: text('group_id').notNull().references(() => courseGroups.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
}, (table) => [uniqueIndex('course_group_members_unique').on(table.groupId, table.userId)]);
