import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { courses } from "./courses";
import { homerooms } from './homerooms';
import { users } from './users';

export const calendarEvents = sqliteTable("calendar_events", {
  id: text("id").primaryKey(),
  courseId: text("course_id").references(() => courses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  eventType: text("event_type").notNull().default("live_class"), // 'live_class' | 'deadline' | 'holiday'
  eventDate: integer("event_date", { mode: "timestamp" }).notNull(),
  teacherId: text('teacher_id').references(() => users.id),
  homeroomId: text('homeroom_id').references(() => homerooms.id),
  room: text('room'),
  meetingUrl: text("meeting_url"),
  meetingProviderId: text("meeting_provider_id").references(() => virtualClassProviders.id),
  meetingDurationMinutes: integer("meeting_duration_minutes"),
  meetingStatus: text("meeting_status").default("scheduled"), // 'scheduled' | 'started' | 'ended' | 'cancelled'
  meetingError: text('meeting_error'),
  changeReason: text('change_reason'),
  notificationStatus: text('notification_status'),
  recordingUrl: text('recording_url'),
  recordingExpiresAt: integer('recording_expires_at', { mode: 'timestamp' }),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const virtualClassProviders = sqliteTable('virtual_class_providers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  joinUrlPrefix: text('join_url_prefix').notNull(),
  credentialEncrypted: text('credential_encrypted'),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  lastCheckedAt: integer('last_checked_at', { mode: 'timestamp' }),
  lastCheckStatus: text('last_check_status'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});
