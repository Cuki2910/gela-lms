import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import { users } from './users';

export const calendarReminderDeliveries = sqliteTable('calendar_reminder_deliveries', {
  id: text('id').primaryKey(),
  sourceType: text('source_type').notNull(),
  sourceId: text('source_id').notNull(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  offsetMinutes: integer('offset_minutes').notNull(),
  deliveredAt: integer('delivered_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
}, (table) => [uniqueIndex('calendar_reminder_delivery_unique').on(table.sourceType, table.sourceId, table.userId, table.offsetMinutes)]);
