import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const loginAttempts = sqliteTable('login_attempts', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  ipAddress: text('ip_address').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});
