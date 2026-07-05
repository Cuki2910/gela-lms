/**
 * Central relations file — Drizzle requires one relations() call per table.
 * Keeping them here avoids circular imports between schema files.
 */
import { relations } from "drizzle-orm";
import { users } from "./users";
import { roles } from "./roles";
import { courses, courseSections, enrollments } from "./courses";
import { activities, activityCompletion } from "./lessons";

// ── Users ───────────────────────────────────────────────
export const usersRelations = relations(users, ({ one, many }) => ({
  role: one(roles, { fields: [users.roleId], references: [roles.id] }),
  enrollments: many(enrollments),
}));

// ── Courses ─────────────────────────────────────────────
export const coursesRelations = relations(courses, ({ many, one }) => ({
  sections: many(courseSections),
  enrollments: many(enrollments),
  creator: one(users, { fields: [courses.createdBy], references: [users.id] }),
}));

export const courseSectionsRelations = relations(courseSections, ({ one, many }) => ({
  course: one(courses, { fields: [courseSections.courseId], references: [courses.id] }),
  activities: many(activities),
}));

export const enrollmentsRelations = relations(enrollments, ({ one }) => ({
  user: one(users, { fields: [enrollments.userId], references: [users.id] }),
  course: one(courses, { fields: [enrollments.courseId], references: [courses.id] }),
}));

// ── Activities & Lessons ────────────────────────────────
export const activitiesRelations = relations(activities, ({ one, many }) => ({
  section: one(courseSections, { fields: [activities.sectionId], references: [courseSections.id] }),
  completions: many(activityCompletion),
}));

export const activityCompletionRelations = relations(activityCompletion, ({ one }) => ({
  user: one(users, { fields: [activityCompletion.userId], references: [users.id] }),
  activity: one(activities, { fields: [activityCompletion.activityId], references: [activities.id] }),
}));
