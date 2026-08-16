"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Send } from "lucide-react";

import { sendChatMessage } from "../actions";

type ChatMessage = {
  id: string;
  senderId: string;
  senderName: string;
  messageText: string;
  sentAt: Date | string | number;
};

type ChatBoxProps = {
  initialMessages: ChatMessage[];
  chatRoomId: string;
  currentUserId: string;
  title: string;
  locale: string;
  timezone: string;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";
}

function timeLabel(value: ChatMessage["sentAt"], locale: string, timezone: string) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, { timeZone: timezone, hour: "2-digit", minute: "2-digit" }).format(date);
}

export default function ChatBox({ initialMessages, chatRoomId, currentUserId, title, locale, timezone }: ChatBoxProps) {
  const isEnglish = locale.startsWith('en');
  const copy = isEnglish ? { you: 'You', error: 'Could not send message.', private: 'Private conversation', empty: 'No messages in this conversation.', placeholder: 'Write a message...', send: 'Send message' } : { you: 'Bạn', error: 'Không thể gửi tin nhắn.', private: 'Hội thoại riêng tư', empty: 'Chưa có tin nhắn trong hội thoại này.', placeholder: 'Viết tin nhắn...', send: 'Gửi tin nhắn' };
  const [messages, setMessages] = useState(initialMessages);
  const [inputText, setInputText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const chatEndRef = useRef<HTMLDivElement>(null);
  const localIdRef = useRef(0);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const text = inputText.trim();
    if (!text) return;

    const localMessage: ChatMessage = {
      id: `local-${chatRoomId}-${localIdRef.current++}`,
      senderId: currentUserId,
      senderName: copy.you,
      messageText: text,
      sentAt: new Date(),
    };
    setMessages((current) => [...current, localMessage]);
    setInputText("");
    setError(null);

    startTransition(async () => {
      const result = await sendChatMessage(chatRoomId, text);
      if (!result.success) {
        setError(result.error ?? copy.error);
        setMessages((current) => current.filter((message) => message.id !== localMessage.id));
      }
    });
  }

  return (
    <section className="flex h-[580px] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <header className="border-b border-gray-100 bg-gela-green p-5 text-white">
        <h2 className="text-lg font-black">{title}</h2>
        <p className="mt-1 text-xs font-semibold text-white/80">{copy.private}</p>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto bg-gray-50/60 p-5">
        {messages.length > 0 ? (
          messages.map((message) => {
            const isMine = message.senderId === currentUserId;

            return (
              <div key={message.id} className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}>
                {!isMine ? (
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gela-gold text-xs font-black text-slate-900">
                    {initials(message.senderName)}
                  </div>
                ) : null}

                <div className={`max-w-[76%] rounded-2xl px-4 py-3 text-sm font-semibold leading-6 shadow-sm ${
                  isMine ? "rounded-br-sm bg-gela-green text-white" : "rounded-bl-sm border border-gray-100 bg-white text-gray-700"
                }`}>
                  {!isMine ? <p className="mb-1 text-xs font-black text-gray-400">{message.senderName}</p> : null}
                  <p>{message.messageText}</p>
                  <span className={`mt-1 block text-right text-[10px] ${isMine ? "text-white/70" : "text-gray-400"}`}>
                    {timeLabel(message.sentAt, locale, timezone)}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="grid h-full place-items-center text-center">
            <p className="text-sm font-semibold text-gray-500">{copy.empty}</p>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {error ? <p className="border-t border-red-100 bg-red-50 px-5 py-3 text-sm font-bold text-red-600">{error}</p> : null}

      <form onSubmit={handleSubmit} className="flex items-center gap-3 border-t border-gray-100 bg-white p-4">
        <input
          type="text"
          value={inputText}
          onChange={(event) => setInputText(event.target.value)}
          placeholder={copy.placeholder}
          disabled={isPending}
          className="h-12 flex-1 rounded-2xl border-2 border-gray-100 bg-gray-50 px-5 text-sm font-semibold text-gray-700 outline-none transition focus:border-gela-green focus:ring-2 focus:ring-gela-green/30 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isPending}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gela-green text-white shadow-sm transition hover:bg-gela-green-dark disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={copy.send}
        >
          <Send className="h-5 w-5" />
        </button>
      </form>
    </section>
  );
}
