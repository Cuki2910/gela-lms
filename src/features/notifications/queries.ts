import 'server-only';

import { desc, eq } from 'drizzle-orm';

import { db } from '@/server/db';
import { notifications } from '@/server/db/schema/notifications';

export async function getNotifications(userId: string) {
  return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).all();
}
