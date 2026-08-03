import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { users } from './users';

export const appSettings = sqliteTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedBy: text('updated_by').references(() => users.id),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const backgroundJobs = sqliteTable('background_jobs', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  status: text('status', { enum: ['scheduled', 'running', 'failed', 'completed'] }).notNull().default('scheduled'),
  scheduledFor: integer('scheduled_for', { mode: 'timestamp' }),
  attempts: integer('attempts').notNull().default(0),
  lastError: text('last_error'),
  payload: text('payload'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});
