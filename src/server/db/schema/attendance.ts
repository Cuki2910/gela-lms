import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import { courses } from './courses';
import { users } from './users';

export const attendanceSessions = sqliteTable('attendance_sessions', {
  id: text('id').primaryKey(),
  courseId: text('course_id').notNull().references(() => courses.id, { onDelete: 'cascade' }),
  attendanceDate: text('attendance_date').notNull(),
  status: text('status').notNull().default('draft'),
  createdBy: text('created_by').notNull().references(() => users.id),
  confirmedBy: text('confirmed_by').references(() => users.id),
  confirmedAt: integer('confirmed_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  uniqueIndex('attendance_sessions_course_date_idx').on(table.courseId, table.attendanceDate),
]);

export const attendanceRecords = sqliteTable('attendance_records', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull().references(() => attendanceSessions.id, { onDelete: 'cascade' }),
  studentId: text('student_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: text('status').notNull(),
  updatedBy: text('updated_by').notNull().references(() => users.id),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  uniqueIndex('attendance_records_session_student_idx').on(table.sessionId, table.studentId),
]);

export const attendanceHistory = sqliteTable('attendance_history', {
  id: text('id').primaryKey(),
  recordId: text('record_id').notNull().references(() => attendanceRecords.id, { onDelete: 'cascade' }),
  previousStatus: text('previous_status'),
  nextStatus: text('next_status').notNull(),
  changedBy: text('changed_by').notNull().references(() => users.id),
  changedAt: integer('changed_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});
