import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import { users } from './users';

export const userImportBatches = sqliteTable('user_import_batches', {
  id: text('id').primaryKey(),
  createdBy: text('created_by').notNull().references(() => users.id),
  idempotencyKey: text('idempotency_key').notNull(),
  templateVersion: text('template_version').notNull().default('1'),
  fileHash: text('file_hash').notNull().default(''),
  status: text('status', { enum: ['preview', 'applied'] }).notNull().default('preview'),
  rowsJson: text('rows_json').notNull(),
  issuesJson: text('issues_json').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  appliedAt: integer('applied_at', { mode: 'timestamp' }),
}, (table) => [uniqueIndex('user_import_batches_creator_idempotency_unique').on(table.createdBy, table.idempotencyKey)]);
