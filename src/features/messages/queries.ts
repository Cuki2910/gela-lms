import "server-only";

import { asc, eq, inArray } from "drizzle-orm";

import { db } from "@/server/db";
import { chatMessages, chatRoomMembers, chatRooms } from "@/server/db/schema/messages";
import { users } from "@/server/db/schema/users";

export async function getChatRoomsForUser(userId: string) {
  const memberships = await db
    .select({ chatRoomId: chatRoomMembers.chatRoomId })
    .from(chatRoomMembers)
    .where(eq(chatRoomMembers.userId, userId))
    .all();
  const roomIds = memberships.map((membership) => membership.chatRoomId);
  if (roomIds.length === 0) return [];

  const [roomRows, memberRows] = await Promise.all([
    db.select().from(chatRooms).where(inArray(chatRooms.id, roomIds)).all(),
    db
      .select({
        chatRoomId: chatRoomMembers.chatRoomId,
        userId: users.id,
        name: users.name,
        email: users.email,
        roleId: users.roleId,
      })
      .from(chatRoomMembers)
      .innerJoin(users, eq(chatRoomMembers.userId, users.id))
      .where(inArray(chatRoomMembers.chatRoomId, roomIds))
      .all(),
  ]);

  return roomRows.map((room) => {
    const members = memberRows.filter((member) => member.chatRoomId === room.id);
    const otherMembers = members.filter((member) => member.userId !== userId);
    const title = otherMembers.map((member) => member.name ?? member.email).filter(Boolean).join(", ") || room.title || "Hội thoại";

    return {
      id: room.id,
      title,
      type: room.type,
      members,
    };
  });
}

export async function getChatMessagesForUser(roomId: string, userId: string) {
  const membership = await db.query.chatRoomMembers.findFirst({
    where: (member, { and, eq }) => and(eq(member.chatRoomId, roomId), eq(member.userId, userId)),
  });
  if (!membership) return [];

  return db
    .select({
      id: chatMessages.id,
      senderId: chatMessages.senderId,
      senderName: users.name,
      messageText: chatMessages.messageText,
      sentAt: chatMessages.sentAt,
    })
    .from(chatMessages)
    .innerJoin(users, eq(chatMessages.senderId, users.id))
    .where(eq(chatMessages.chatRoomId, roomId))
    .orderBy(asc(chatMessages.sentAt))
    .all();
}
