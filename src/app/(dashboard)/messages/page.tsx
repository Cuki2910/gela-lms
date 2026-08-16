import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { redirect } from "next/navigation";

import ChatBox from "@/features/messages/components/chat-box";
import { getChatMessagesForUser, getChatRoomsForUser } from "@/features/messages/queries";
import { requireUser } from "@/server/auth/session";

type MessagesPageProps = {
  searchParams: Promise<{ roomId?: string | string[] }>;
};

export default async function MessagesPage({ searchParams }: MessagesPageProps) {
  const user = await requireUser();
  const isEnglish = user.locale === 'en-US';
  const copy = isEnglish ? { title: 'Messages', intro: 'Choose a conversation to exchange messages. You only see conversations where you are a member.', conversations: 'Conversations', members: 'members', empty: 'No conversations yet.', emptyTitle: 'No conversations', emptyBody: 'Messages will appear here after GELA creates a conversation with a teacher or parent.', user: 'User' } : { title: 'Hộp tin nhắn', intro: 'Chọn đúng hội thoại để trao đổi. Tài khoản chỉ thấy các hội thoại có mình là thành viên.', conversations: 'Hội thoại', members: 'thành viên', empty: 'Chưa có hội thoại nào.', emptyTitle: 'Chưa có hội thoại', emptyBody: 'Khi GELA tạo hội thoại với giáo viên hoặc phụ huynh, tin nhắn sẽ xuất hiện tại đây.', user: 'Người dùng' };
  if (user.roleId === "parent") redirect("/");

  const params = await searchParams;
  const requestedRoomId = Array.isArray(params.roomId) ? params.roomId[0] : params.roomId;
  const rooms = await getChatRoomsForUser(user.id);
  const selectedRoom = rooms.find((room) => room.id === requestedRoomId) ?? rooms[0] ?? null;
  const messages = selectedRoom ? await getChatMessagesForUser(selectedRoom.id, user.id) : [];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-extrabold text-gray-800">
          <MessageSquare className="h-8 w-8 text-gela-green" />
          {copy.title}</h1>
        <p className="mt-1 text-sm font-semibold text-gray-500">{copy.intro}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        <aside className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
          <h2 className="px-2 text-sm font-black uppercase tracking-[0.18em] text-gray-400">{copy.conversations}</h2>
          <div className="mt-4 space-y-2">
            {rooms.map((room) => (
              <Link
                key={room.id}
                href={`/messages?roomId=${room.id}`}
                className={`block rounded-2xl border px-4 py-3 text-sm transition ${
                  room.id === selectedRoom?.id ? "border-gela-green bg-[#e8f5e1] text-[#4d8f2f]" : "border-gray-100 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span className="block font-black">{room.title}</span>
                <span className="mt-1 block text-xs font-semibold text-gray-500">
                  {room.members.length} {copy.members}</span>
              </Link>
            ))}

            {rooms.length === 0 ? (
              <div className="rounded-2xl bg-gray-50 p-5 text-sm font-semibold leading-6 text-gray-500">{copy.empty}
              </div>
            ) : null}
          </div>
        </aside>

        {selectedRoom ? (
          <ChatBox
            key={selectedRoom.id}
            initialMessages={messages.map((message) => ({
              id: message.id,
              senderId: message.senderId,
              senderName: message.senderName ?? copy.user,
              messageText: message.messageText,
              sentAt: message.sentAt ?? new Date(),
            }))}
            chatRoomId={selectedRoom.id}
            currentUserId={user.id}
            title={selectedRoom.title}
            locale={user.locale}
            timezone={user.timezone}
          />
        ) : (
          <section className="grid min-h-[420px] place-items-center rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center shadow-sm">
            <div>
              <MessageSquare className="mx-auto h-10 w-10 text-gray-300" />
              <h2 className="mt-4 text-xl font-black text-gray-800">{copy.emptyTitle}</h2>
              <p className="mt-2 text-sm font-semibold text-gray-500">{copy.emptyBody}
              </p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
