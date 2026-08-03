import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import { courses } from './courses';
import { users } from './users';

export const cohorts = sqliteTable('cohorts', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description'),
  createdBy: text('created_by').notNull().references(() => users.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const cohortMembers = sqliteTable('cohort_members', {
  id: text('id').primaryKey(),
  cohortId: text('cohort_id').notNull().references(() => cohorts.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id),
  status: text('status', { enum: ['active', 'removed'] }).notNull().default('active'),
  joinedAt: integer('joined_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  removedAt: integer('removed_at', { mode: 'timestamp' }),
}, (table) => [uniqueIndex('cohort_members_unique').on(table.cohortId, table.userId)]);

export const cohortCourseEnrollments = sqliteTable('cohort_course_enrollments', {
  id: text('id').primaryKey(),
  cohortId: text('cohort_id').notNull().references(() => cohorts.id, { onDelete: 'cascade' }),
  courseId: text('course_id').notNull().references(() => courses.id, { onDelete: 'cascade' }),
  role: text('role', { enum: ['student', 'teacher'] }).notNull().default('student'),
  status: text('status', { enum: ['pending', 'active', 'suspended'] }).notNull().default('active'),
  effectiveFrom: integer('effective_from', { mode: 'timestamp' }),
  effectiveUntil: integer('effective_until', { mode: 'timestamp' }),
}, (table) => [uniqueIndex('cohort_course_enrollments_unique').on(table.cohortId, table.courseId)]);
