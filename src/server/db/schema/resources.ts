import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { courseSections } from './courses';

export const courseResources = sqliteTable('course_resources', {
  id: text('id').primaryKey(),
  sectionId: text('section_id').notNull().references(() => courseSections.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  title: text('title').notNull(),
  content: text('content'),
  url: text('url'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});
