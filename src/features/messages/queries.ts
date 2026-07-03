import { db } from "@/server/db";
import { chatRooms, chatRoomMembers, chatMessages } from "@/server/db/schema/messages";
import { users } from "@/server/db/schema/users";
import { eq, and } from "drizzle-orm";

const MOCK_USER_ID = "khang-id";
const TEACHER_USER_ID = "teacher-john-id";

// Helper to seed sample conversation if database is empty
async function ensureSampleChat() {
  try {
    const existingRoom = await db.query.chatRooms.findFirst({
      where: eq(chatRooms.id, "room-1"),
    });

    if (!existingRoom) {
      // Ensure Teacher John user exists
      const teacherExists = await db.query.users.findFirst({
        where: eq(users.id, TEACHER_USER_ID),
      });
      if (!teacherExists) {
        await db.insert(users).values({
          id: TEACHER_USER_ID,
          name: "Teacher John",
          email: "john@gela.edu.vn",
        });
      }

      // Ensure Khang user exists
      const studentExists = await db.query.users.findFirst({
        where: eq(users.id, MOCK_USER_ID),
      });
      if (!studentExists) {
        await db.insert(users).values({
          id: MOCK_USER_ID,
          name: "Khang Nguyễn Phúc",
          email: "khangnp@gela.edu.vn",
        });
      }

      // Create Chat Room
      await db.insert(chatRooms).values({
        id: "room-1",
        title: "Teacher John & Khang",
        type: "direct",
      });

      // Link members
      await db.insert(chatRoomMembers).values([
        { id: "member-1", chatRoomId: "room-1", userId: MOCK_USER_ID },
        { id: "member-2", chatRoomId: "room-1", userId: TEACHER_USER_ID },
      ]);

      // Seed messages
      await db.insert(chatMessages).values([
        {
          id: "m-1",
          chatRoomId: "room-1",
          senderId: TEACHER_USER_ID,
          messageText: "Chào Khang! Tuần này con học từ vựng đầy đủ và làm bài trắc nghiệm rất tốt nhé! 🌟",
          sentAt: new Date(Date.now() - 3600 * 1000 * 2), // 2 hours ago
        },
        {
          id: "m-2",
          chatRoomId: "room-1",
          senderId: MOCK_USER_ID,
          messageText: "Con cảm ơn thầy John ạ! Con sẽ cố gắng học bài thật ngoan.",
          sentAt: new Date(Date.now() - 3600 * 1000 * 1.8), // 1.8 hours ago
        },
        {
          id: "m-3",
          chatRoomId: "room-1",
          senderId: TEACHER_USER_ID,
          messageText: "Tốt lắm con. Khi nào làm xong bài tập ghi âm hội thoại, con gửi file lên hệ thống để thầy chấm điểm nhé! 👍",
          sentAt: new Date(Date.now() - 3600 * 1000), // 1 hour ago
        }
      ]);
    }
  } catch (err) {
    console.error("Error in ensureSampleChat:", err);
  }
}

export async function getDirectChatMessages(roomId = "room-1") {
  await ensureSampleChat();

  return await db.query.chatMessages.findMany({
    where: eq(chatMessages.chatRoomId, roomId),
    orderBy: (msg, { asc }) => [asc(msg.sentAt)],
  });
}
