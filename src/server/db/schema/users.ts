import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { roles } from "./roles";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified"),
  image: text("image"),
  passwordHash: text("password_hash"),
  roleId: text("role_id").references(() => roles.id),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
