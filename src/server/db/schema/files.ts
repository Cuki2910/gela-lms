import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { users } from "./users";

export const files = sqliteTable("files", {
  id: text("id").primaryKey(),
  uploadedBy: text("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  originalName: text("original_name").notNull(),
  storageKey: text("storage_key").notNull().unique(),
  fileSize: integer("file_size").notNull(),
  mimeType: text("mime_type"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
