import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { users } from "./users";
import { activities } from "./lessons";
import { files } from "./files";

export const assignments = sqliteTable("assignments", {
  id: text("id").primaryKey(),
  activityId: text("activity_id").notNull().references(() => activities.id, { onDelete: "cascade" }),
  dueDate: integer("due_date", { mode: "timestamp" }),
  cutoffDate: integer("cutoff_date", { mode: "timestamp" }),
  maxFileSize: integer("max_file_size").default(10485760), // default 10MB
  allowedFileTypes: text("allowed_file_types").default("*"), // e.g. 'pdf,docx,png'
  maxGrade: real("max_grade").default(100.0),
  submissionType: text("submission_type").notNull().default("file"), // 'file' | 'text' | 'both'
  allowResubmit: integer("allow_resubmit", { mode: "boolean" }).default(false),
  materialVideoUrl: text("material_video_url"),
  materialFileId: text("material_file_id").references(() => files.id, { onDelete: "set null" }),
});

export const submissions = sqliteTable("submissions", {
  id: text("id").primaryKey(),
  assignmentId: text("assignment_id").notNull().references(() => assignments.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("draft"), // 'draft' | 'submitted' | 'graded'
  textResponse: text("text_response"),
  submittedAt: integer("submitted_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  grade: real("grade"),
  feedback: text("feedback"),
  gradedBy: text("graded_by").references(() => users.id, { onDelete: "set null" }),
  gradedAt: integer("graded_at", { mode: "timestamp" }),
});

export const submissionFiles = sqliteTable("submission_files", {
  id: text("id").primaryKey(),
  submissionId: text("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
  fileId: text("file_id").notNull().references(() => files.id, { onDelete: "cascade" }),
});
