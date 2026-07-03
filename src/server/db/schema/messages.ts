import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { users } from "./users";

export const chatRooms = sqliteTable("chat_rooms", {
  id: text("id").primaryKey(),
  title: text("title"),
  type: text("type").notNull().default("direct"), // 'direct' | 'group'
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const chatRoomMembers = sqliteTable("chat_room_members", {
  id: text("id").primaryKey(),
  chatRoomId: text("chat_room_id").notNull().references(() => chatRooms.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  joinedAt: integer("joined_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const chatMessages = sqliteTable("chat_messages", {
  id: text("id").primaryKey(),
  chatRoomId: text("chat_room_id").notNull().references(() => chatRooms.id, { onDelete: "cascade" }),
  senderId: text("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  messageText: text("message_text").notNull(),
  sentAt: integer("sent_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
