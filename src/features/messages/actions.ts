"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { chatMessages, chatRoomMembers } from "@/server/db/schema/messages";

import { createNotifications } from '@/features/notifications/actions';

export async function sendChatMessage(chatRoomId: string, messageText: string) {
  const user = await requireUser();
  const text = messageText.trim();
  if (!text) return { success: false, error: "Tin nhắn trống" };

  const membership = await db.query.chatRoomMembers.findFirst({
    where: and(eq(chatRoomMembers.chatRoomId, chatRoomId), eq(chatRoomMembers.userId, user.id)),
  });
  if (!membership) return { success: false, error: "Bạn không thuộc hội thoại này" };

  const id = `msg-${Date.now()}-${user.id}`;
  await db.insert(chatMessages).values({
    id,
    chatRoomId,
    senderId: user.id,
    messageText: text,
    sentAt: new Date(),
  });

  revalidatePath("/messages");
  const recipients = await db.select({ userId: chatRoomMembers.userId }).from(chatRoomMembers).where(eq(chatRoomMembers.chatRoomId, chatRoomId)).all();
  await createNotifications(recipients.filter((recipient) => recipient.userId !== user.id).map((recipient) => recipient.userId), 'New message', `${user.name ?? 'A user'} sent you a message.`, 'message');
  return { success: true, message: { id, senderId: user.id, senderName: user.name, messageText: text, sentAt: new Date() } };
}
