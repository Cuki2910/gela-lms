"use client";

import React, { useState, useEffect, useRef, useTransition } from "react";
import { sendChatMessage } from "../actions";
import { Send } from "lucide-react";

interface ChatMessage {
  id: string;
  senderId: string;
  messageText: string;
  sentAt: Date;
}

interface ChatBoxProps {
  initialMessages: ChatMessage[];
  chatRoomId: string;
  currentUserId: string;
}

export default function ChatBox({ initialMessages, chatRoomId, currentUserId }: ChatBoxProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [inputText, setInputText] = useState("");
  const [isPending, startTransition] = useTransition();
  const chatEndRef = useRef<HTMLDivElement>(null);
  const localIdRef = useRef(0);

  const CURRENT_USER_ID = currentUserId;
  const TEACHER_USER_ID = "teacher-john-id";

  const quickReplies = [
    "Con chào thầy ạ! 👋",
    "Con đã nộp bài tập rồi ạ! 👍",
    "Bài học hôm nay rất vui ạ! 🎉",
    "Thầy giải thích giúp con phần này với ạ! 📚"
  ];

  // Auto scroll to bottom
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = (textToSend: string) => {
    if (!textToSend.trim()) return;

    // 1. Immediately append student message to local state
    const studentMsg: ChatMessage = {
      id: `local-${chatRoomId}-${localIdRef.current++}`,
      senderId: CURRENT_USER_ID,
      messageText: textToSend,
      sentAt: new Date(),
    };
    setMessages((prev) => [...prev, studentMsg]);
    setInputText("");

    // 2. Trigger server action
    startTransition(async () => {
      const res = await sendChatMessage(chatRoomId, textToSend);
      if (res.success) {
        // To simulate Teacher John's smart reply in a lively way:
        // We set a 1-second timeout, then simulate adding the reply to local state!
        setTimeout(() => {
          let replyText = "Thầy chào Khang! Con học bài ngoan nhé. Thầy sẽ phản hồi sớm!";
          const normalized = textToSend.trim().toLowerCase();
          
          if (normalized.includes("chào") || normalized.includes("hello") || normalized.includes("hi")) {
            replyText = "Chào Khang nhé! Hôm nay con đã vào học tiếng Anh chưa? Thầy thấy con đạt điểm cao bài quiz từ vựng lắm đó! 🌟";
          } else if (normalized.includes("nộp bài") || normalized.includes("xong") || normalized.includes("bài tập")) {
            replyText = "Tuyệt vời! Thầy đã nhận được bài làm của con rồi. Thầy sẽ chấm và gửi nhận xét sớm cho Khang nhé! 👍";
          } else if (normalized.includes("khó") || normalized.includes("giúp")) {
            replyText = "Con đang gặp khó khăn ở phần nào thế? Con có thể hỏi bố mẹ hỗ trợ hoặc ghi âm lại câu hỏi gửi thầy nhé! 📚";
          } else if (normalized.includes("vui")) {
            replyText = "Thầy rất vui vì con thích bài giảng hôm nay! Tiếp tục học tập chăm chỉ để tích sao vàng nhé con! 🌟🎉";
          }

          const teacherReply: ChatMessage = {
            id: `local-reply-${chatRoomId}-${localIdRef.current++}`,
            senderId: TEACHER_USER_ID,
            messageText: replyText,
            sentAt: new Date(),
          };

          setMessages((prev) => [...prev, teacherReply]);
        }, 1000);
      }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(inputText);
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-[35px] border border-gray-100 shadow-md overflow-hidden flex flex-col h-[580px]">
      
      {/* 1. Header: Teacher Profile */}
      <div className="bg-gradient-to-r from-[#72bf44]/90 to-[#5ea338] p-5 text-white flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center font-bold text-gray-800 text-lg shadow-md border-2 border-white">
              TJ
            </div>
            {/* Status indicator */}
            <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-400 border-2 border-white rounded-full"></span>
          </div>
          <div>
            <h3 className="font-extrabold text-base leading-none">Teacher John</h3>
            <span className="text-[10px] text-white/70 font-semibold uppercase tracking-wider block mt-1">
              Giáo viên bản ngữ (GELA)
            </span>
          </div>
        </div>
        <span className="text-xs bg-white/20 backdrop-blur-md px-3 py-1 rounded-full font-bold">
          Trực tuyến
        </span>
      </div>

      {/* 2. Messages Log */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/50">
        {messages.map((msg) => {
          const isStudent = msg.senderId === CURRENT_USER_ID;
          return (
            <div 
              key={msg.id}
              className={`flex ${isStudent ? "justify-end" : "justify-start"} items-end gap-2`}
            >
              {!isStudent && (
                <div className="w-8 h-8 rounded-full bg-[#ffd101] flex items-center justify-center text-xs font-extrabold text-gray-800 shadow-sm border border-white shrink-0">
                  TJ
                </div>
              )}
              
              <div 
                className={`max-w-[75%] p-4 rounded-[22px] text-sm font-semibold shadow-sm leading-relaxed ${
                  isStudent
                    ? "bg-[#72bf44] text-white rounded-br-sm"
                    : "bg-white text-gray-700 rounded-bl-sm border border-gray-100"
                }`}
              >
                <p>{msg.messageText}</p>
                <span className={`text-[9px] block text-right mt-1.5 ${isStudent ? "text-white/70" : "text-gray-400"}`}>
                  {new Date(msg.sentAt).toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={chatEndRef} />
      </div>

      {/* 3. Preselected Quick Replies */}
      <div className="px-5 py-3 border-t border-gray-50 flex flex-wrap gap-2 justify-center bg-white">
        {quickReplies.map((reply, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSend(reply)}
            disabled={isPending}
            className="text-xs font-bold bg-gray-50 hover:bg-[#e8f5e1] hover:text-[#5ea338] px-3.5 py-2 rounded-full border border-gray-100 transition-all select-none disabled:opacity-50"
          >
            {reply}
          </button>
        ))}
      </div>

      {/* 4. Text Input Form */}
      <form 
        onSubmit={handleSubmit}
        className="p-4 border-t border-gray-100 bg-white flex items-center gap-3"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Viết tin nhắn cho thầy cô tại đây nhé... ✏️"
          disabled={isPending}
          className="flex-1 h-12 bg-gray-50 rounded-2xl border-2 border-gray-100 px-5 font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-[#72bf44]/50 focus:border-[#72bf44] transition-all placeholder:text-gray-400"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isPending}
          className="w-12 h-12 rounded-2xl bg-[#72bf44] hover:bg-[#5ea338] text-white flex items-center justify-center shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
