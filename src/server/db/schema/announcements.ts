import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { courses } from './courses';
import { users } from './users';

export const courseAnnouncements = sqliteTable('course_announcements', {
  id: text('id').primaryKey(),
  courseId: text('course_id').notNull().references(() => courses.id, { onDelete: 'cascade' }),
  authorId: text('author_id').notNull().references(() => users.id),
  title: text('title').notNull(),
  body: text('body').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});
