import React from "react";
import { getDirectChatMessages } from "@/features/messages/queries";
import ChatBox from "@/features/messages/components/chat-box";
import { MessageSquare } from "lucide-react";
import { requireUser } from "@/server/auth/session";

export default async function MessagesPage() {
  const user = await requireUser();
  const messages = await getDirectChatMessages("room-1");
  const formattedMessages = messages.map((msg) => ({
    id: msg.id,
    senderId: msg.senderId,
    messageText: msg.messageText,
    sentAt: msg.sentAt ? new Date(msg.sentAt) : new Date(),
  }));

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-gray-800 flex items-center gap-2">
          <MessageSquare className="text-[#72bf44] w-8 h-8" />
          Hộp Tin Nhắn 💬
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Học sinh có thể trò chuyện trực tiếp và hỏi đáp các câu hỏi học tập với Thầy Cô giáo.
        </p>
      </div>

      <ChatBox initialMessages={formattedMessages} chatRoomId="room-1" currentUserId={user.id} />
    </div>
  );
}
