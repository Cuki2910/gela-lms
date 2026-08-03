import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { users } from "./users";

export const auditLog = sqliteTable("audit_log", {
  id: text("id").primaryKey(),
  actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  metadata: text("metadata"),
  ipAddress: text('ip_address'),
  result: text('result', { enum: ['success', 'failure'] }).notNull().default('success'),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
