import { db } from "@/server/db";
import { chatMessages } from "@/server/db/schema/messages";
import { eq } from "drizzle-orm";

export async function getDirectChatMessages(roomId = "room-1") {
  return await db.query.chatMessages.findMany({
    where: eq(chatMessages.chatRoomId, roomId),
    orderBy: (msg, { asc }) => [asc(msg.sentAt)],
  });
}
