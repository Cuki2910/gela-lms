"use server";

import { db } from "@/server/db";
import { chatMessages, chatRoomMembers } from "@/server/db/schema/messages";
import { eq, and } from "drizzle-orm";

const MOCK_USER_ID = "khang-id";
const TEACHER_USER_ID = "teacher-john-id";

export async function sendChatMessage(chatRoomId: string, messageText: string) {
  try {
    // 1. Insert student message
    const studentMsgId = `msg-${Date.now()}`;
    await db.insert(chatMessages).values({
      id: studentMsgId,
      chatRoomId,
      senderId: MOCK_USER_ID,
      messageText,
      sentAt: new Date(),
    });

    // 2. Simulate smart auto-reply from Teacher John (triggered in database)
    const normalizedText = messageText.trim().toLowerCase();
    let replyText = "Thầy chào Khang! Con học bài ngoan nhé. Thầy sẽ phản hồi sớm!";

    if (normalizedText.includes("chào") || normalizedText.includes("hello") || normalizedText.includes("hi")) {
      replyText = "Chào Khang nhé! Hôm nay con đã vào học tiếng Anh chưa? Thầy thấy con đạt điểm cao bài quiz từ vựng lắm đó! 🌟";
    } else if (normalizedText.includes("nộp bài") || normalizedText.includes("xong") || normalizedText.includes("bài tập")) {
      replyText = "Tuyệt vời! Thầy đã nhận được bài làm của con rồi. Thầy sẽ chấm và gửi nhận xét sớm cho Khang nhé! 👍";
    } else if (normalizedText.includes("khó") || normalizedText.includes("giúp")) {
      replyText = "Con đang gặp khó khăn ở phần nào thế? Con có thể hỏi bố mẹ hỗ trợ hoặc ghi âm lại câu hỏi gửi thầy nhé! 📚";
    }

    // Insert reply message with a 1-second database timestamp offset
    const teacherMsgId = `msg-reply-${Date.now()}`;
    await db.insert(chatMessages).values({
      id: teacherMsgId,
      chatRoomId,
      senderId: TEACHER_USER_ID,
      messageText: replyText,
      sentAt: new Date(Date.now() + 1000), // Offset slightly to guarantee order
    });

    return { success: true };
  } catch (error) {
    console.error("Error in sendChatMessage:", error);
    return { success: false, error: "Không thể gửi tin nhắn" };
  }
}
