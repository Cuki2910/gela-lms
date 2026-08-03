import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { activities } from "./lessons";
import { users } from "./users";
import { courseGroups } from './courses';

export const quizzes = sqliteTable("quizzes", {
  id: text("id").primaryKey(),
  activityId: text("activity_id").references(() => activities.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  timeLimit: integer("time_limit"), // in seconds
  openDate: integer('open_date', { mode: 'timestamp' }),
  dueDate: integer('due_date', { mode: 'timestamp' }),
  gradingMethod: text('grading_method').notNull().default('highest'),
  navigationMode: text('navigation_mode').notNull().default('free'),
  feedbackVisibility: text('feedback_visibility').notNull().default('after_release'),
  randomQuestionCount: integer('random_question_count').notNull().default(0),
  shuffleOptions: integer('shuffle_options', { mode: 'boolean' }).notNull().default(false),
  maxAttempts: integer("max_attempts").default(1),
  passingGrade: real("passing_grade").default(50.0), // percentage
  visible: integer("visible", { mode: "boolean" }).default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const questions = sqliteTable("questions", {
  id: text("id").primaryKey(),
  quizId: text("quiz_id").notNull().references(() => quizzes.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'multiple_choice' | 'multiple_select' | 'true_false' | 'matching' | 'short_answer' | 'numerical' | 'essay'
  text: text("text").notNull(),
  points: real("points").default(1.0),
  sortOrder: integer("sort_order").default(0),
  explanation: text("explanation"),
});

export const questionOptions = sqliteTable("question_options", {
  id: text("id").primaryKey(),
  questionId: text("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  isCorrect: integer("is_correct", { mode: "boolean" }).default(false),
  sortOrder: integer("sort_order").default(0),
});

export const quizAttempts = sqliteTable("quiz_attempts", {
  id: text("id").primaryKey(),
  quizId: text("quiz_id").notNull().references(() => quizzes.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  attemptNumber: integer("attempt_number").notNull(),
  status: text("status").notNull().default("in_progress"), // 'in_progress' | 'submitted'
  startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
  finishedAt: integer("finished_at", { mode: "timestamp" }),
  score: real("score"), // percentage (0.0 to 100.0)
  pointsEarned: real("points_earned"),
  maxScore: real("max_score"),
});

export const quizResponses = sqliteTable("quiz_responses", {
  id: text("id").primaryKey(),
  attemptId: text("attempt_id").notNull().references(() => quizAttempts.id, { onDelete: "cascade" }),
  questionId: text("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  selectedOptionIds: text("selected_option_ids"), // Comma-separated list of option IDs
  textResponse: text("text_response"),
  isCorrect: integer("is_correct", { mode: "boolean" }),
  pointsEarned: real("points_earned"),
});

export const quizOverrides = sqliteTable('quiz_overrides', {
  id: text('id').primaryKey(),
  quizId: text('quiz_id').notNull().references(() => quizzes.id, { onDelete: 'cascade' }),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  groupId: text('group_id').references(() => courseGroups.id, { onDelete: 'cascade' }),
  dueDate: integer('due_date', { mode: 'timestamp' }),
  timeLimit: integer('time_limit'),
  maxAttempts: integer('max_attempts'),
  createdBy: text('created_by').notNull().references(() => users.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});
