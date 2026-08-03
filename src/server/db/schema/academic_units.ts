import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const academicUnits = sqliteTable('academic_units', {
  id: text('id').primaryKey(),
  parentId: text('parent_id'),
  type: text('type', { enum: ['organization', 'campus', 'school'] }).notNull(),
  name: text('name').notNull(),
  code: text('code').notNull(),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
}, (table) => [uniqueIndex('academic_units_code_unique').on(table.code)]);
