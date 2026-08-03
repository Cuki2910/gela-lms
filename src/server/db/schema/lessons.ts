import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { courseGroups, courseSections } from './courses';
import { users } from './users';
import { files } from './files';

export const activities = sqliteTable('activities', {
  id: text('id').primaryKey(),
  sectionId: text('section_id').notNull().references(
    () => courseSections.id,
    { onDelete: 'cascade' },
  ),
  groupId: text('group_id').references(() => courseGroups.id, { onDelete: 'set null' }),
  type: text('type').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  sortOrder: integer('sort_order').default(0),
  visible: integer('visible', { mode: 'boolean' }).default(true),
  availableFrom: integer('available_from', { mode: 'timestamp' }),
  availableUntil: integer('available_until', { mode: 'timestamp' }),
  prerequisiteActivityId: text('prerequisite_activity_id'),
  minimumScore: real('minimum_score'),
  profileField: text('profile_field'),
  profileValue: text('profile_value'),
  completionMode: text('completion_mode').notNull().default('automatic'),
  completionThreshold: real('completion_threshold'),
  gradesReleased: integer('grades_released', { mode: 'boolean' }).default(false),
  gradesReleasedAt: integer('grades_released_at', { mode: 'timestamp' }),
  gradesReleasedBy: text('grades_released_by').references(() => users.id),
});

export const lessons = sqliteTable('lessons', {
  id: text('id').primaryKey(),
  activityId: text('activity_id').notNull().references(() => activities.id, { onDelete: 'cascade' }),
  contentHtml: text('content_html'),
  videoUrl: text('video_url'),
  videoDuration: integer('video_duration'),
  estimatedTime: integer('estimated_time'),
  kind: text('kind', { enum: ['standard', 'flashcard'] }).notNull().default('standard'),
});

export const lessonFlashcards = sqliteTable('lesson_flashcards', {
  id: text('id').primaryKey(),
  lessonId: text('lesson_id').notNull().references(() => lessons.id, { onDelete: 'cascade' }),
  imageFileId: text('image_file_id').references(() => files.id, { onDelete: 'set null' }),
  english: text('english').notNull(),
  vietnamese: text('vietnamese').notNull(),
  meaning: text('meaning').notNull(),
  sortOrder: integer('sort_order').notNull(),
}, (table) => [
  index('lesson_flashcards_lesson_sort_idx').on(table.lessonId, table.sortOrder),
]);

export const activityCompletion = sqliteTable('activity_completion', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  activityId: text('activity_id').notNull().references(() => activities.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('complete'),
  completedAt: integer('completed_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});
