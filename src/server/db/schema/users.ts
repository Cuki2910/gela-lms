import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { roles } from "./roles";
import { academicUnits } from './academic_units';

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified"),
  image: text("image"),
  passwordHash: text("password_hash"),
  mfaSecret: text("mfa_secret"),
  mfaEnabled: integer("mfa_enabled", { mode: "boolean" }).default(false),
  mfaRequired: integer('mfa_required', { mode: 'boolean' }).default(false),
  mfaRecoveryCodes: text('mfa_recovery_codes'),
  mfaRecoveryCodesPreview: text('mfa_recovery_codes_preview'),
  sessionInvalidBefore: integer("session_invalid_before", { mode: "timestamp" }),
  sessionVersion: integer("session_version"),
  mustChangePassword: integer("must_change_password", { mode: "boolean" }).default(false),
  phone: text("phone"),
  studentCode: text('student_code').unique(),
  teacherCode: text('teacher_code').unique(),
  campusId: text('campus_id').references(() => academicUnits.id),
  locale: text('locale').notNull().default('vi-VN'),
  timezone: text('timezone').notNull().default('Asia/Ho_Chi_Minh'),
  status: text("status", { enum: ["active", "suspended", "pending", "archived", "graduated", "left"] }).default("active").notNull(),
  roleId: text("role_id").references(() => roles.id),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  deletedAt: integer("deleted_at", { mode: "timestamp" }),
});
