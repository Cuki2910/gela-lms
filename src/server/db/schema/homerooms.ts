import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import { academicUnits } from './academic_units';
import { users } from './users';

export const homerooms = sqliteTable('homerooms', {
  id: text('id').primaryKey(),
  campusId: text('campus_id').notNull().references(() => academicUnits.id),
  name: text('name').notNull(),
  capacity: integer('capacity').notNull().default(30),
  enforceCapacity: integer('enforce_capacity', { mode: 'boolean' }).notNull().default(true),
  teacherId: text('teacher_id').references(() => users.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
}, (table) => [uniqueIndex('homerooms_campus_name_unique').on(table.campusId, table.name)]);

export const homeroomMemberships = sqliteTable('homeroom_memberships', {
  id: text('id').primaryKey(),
  homeroomId: text('homeroom_id').notNull().references(() => homerooms.id, { onDelete: 'cascade' }),
  studentId: text('student_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: text('status', { enum: ['active', 'ended'] }).notNull().default('active'),
  effectiveFrom: integer('effective_from', { mode: 'timestamp' }),
  effectiveUntil: integer('effective_until', { mode: 'timestamp' }),
  endedAt: integer('ended_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
}, (table) => [uniqueIndex('homeroom_memberships_unique').on(table.homeroomId, table.studentId, table.createdAt)]);
