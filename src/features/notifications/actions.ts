'use server';

import { and, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { generateId } from '@/lib/crypto';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { notifications } from '@/server/db/schema/notifications';

export async function createNotifications(userIds: string[], title: string, messageText: string, type: string) {
  const uniqueUserIds = [...new Set(userIds)];
  if (uniqueUserIds.length === 0) return;
  await db.insert(notifications).values(uniqueUserIds.map((userId) => ({ id: generateId(), userId, title, messageText, type })));
}

const notificationIdSchema = z.string().regex(/^[a-f0-9]{32}$/);

export async function markNotificationReadAction(formData: FormData) {
  const user = await requireUser();
  const id = notificationIdSchema.safeParse(formData.get('id'));
  if (!id.success) redirect('/notifications');
  await db.update(notifications).set({ isRead: true }).where(and(eq(notifications.id, id.data), eq(notifications.userId, user.id)));
  revalidatePath('/notifications');
  redirect('/notifications');
}
