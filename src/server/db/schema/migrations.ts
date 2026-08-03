import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import { users } from './users';

export const legacyMigrationBatches = sqliteTable('legacy_migration_batches', {
  id: text('id').primaryKey(),
  createdBy: text('created_by').notNull().references(() => users.id),
  fileName: text('file_name').notNull(),
  fileHash: text('file_hash').notNull(),
  status: text('status', { enum: ['preview', 'applied'] }).notNull().default('preview'),
  rowsJson: text('rows_json').notNull(),
  reportJson: text('report_json').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  appliedAt: integer('applied_at', { mode: 'timestamp' }),
}, (table) => [uniqueIndex('legacy_migration_batches_creator_hash_unique').on(table.createdBy, table.fileHash)]);
