"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/server/db";
import { courses, courseSections, enrollments } from "@/server/db/schema/courses";
import { activities } from "@/server/db/schema/lessons";
import { requireRole, requireUser } from "@/server/auth/session";
import { generateId } from "@/lib/crypto";
import { getCourseIdForSection, getVisibleCourse, requireCourseRole } from "./access";
import { invalidateUserLearningCache } from "@/features/learning-cache";

export async function createCourseAction(formData: FormData) {
  const user = await requireRole("teacher");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!title) redirect("/courses?error=validation");

  const id = generateId();
  await db.insert(courses).values({
    id,
    title,
    description: description || null,
    createdBy: user.id,
    visible: true,
  });

  // Auto-enroll creator as teacher
  await db.insert(enrollments).values({
    id: generateId(),
    userId: user.id,
    courseId: id,
    role: "teacher",
    status: "active",
  });

  invalidateUserLearningCache(user.id, ["courses", "calendar"], ["courses"]);
  redirect(`/courses/${id}`);
}

export async function addSectionAction(formData: FormData) {
  const user = await requireRole("teacher");
  const courseId = String(formData.get("courseId") ?? "");
  const title = String(formData.get("title") ?? "").trim();

  if (!courseId || !title) return;
  await requireCourseRole(user.id, courseId, ["teacher"]);

  // Get max sort order
  const last = await db
    .select({ sortOrder: courseSections.sortOrder })
    .from(courseSections)
    .where(eq(courseSections.courseId, courseId))
    .orderBy(courseSections.sortOrder)
    .all();
  const nextOrder = (last.length > 0 ? (last[last.length - 1]?.sortOrder ?? 0) + 1 : 0);

  await db.insert(courseSections).values({
    id: generateId(),
    courseId,
    title,
    sortOrder: nextOrder,
  });

  invalidateUserLearningCache(user.id, [], ["courses"]);
  redirect(`/courses/${courseId}`);
}

export async function addActivityAction(formData: FormData) {
  const user = await requireRole("teacher");
  const sectionId = String(formData.get("sectionId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "lesson");
  const courseId = String(formData.get("courseId") ?? "");

  if (!sectionId || !title) return;
  const sectionCourseId = await getCourseIdForSection(sectionId);
  if (!sectionCourseId || (courseId && courseId !== sectionCourseId)) redirect("/courses");
  await requireCourseRole(user.id, sectionCourseId, ["teacher"]);

  const last = await db
    .select({ sortOrder: activities.sortOrder })
    .from(activities)
    .where(eq(activities.sectionId, sectionId))
    .orderBy(activities.sortOrder)
    .all();
  const nextOrder = (last.length > 0 ? (last[last.length - 1]?.sortOrder ?? 0) + 1 : 0);

  await db.insert(activities).values({
    id: generateId(),
    sectionId,
    type,
    title,
    sortOrder: nextOrder,
  });

  invalidateUserLearningCache(user.id, [], ["courses"]);
  redirect(`/courses/${sectionCourseId}`);
}

export async function enrollAction(formData: FormData) {
  const user = await requireUser();
  const courseId = String(formData.get("courseId") ?? "");
  if (!courseId) return;
  const course = await getVisibleCourse(courseId);
  if (!course) redirect("/courses");

  // Check not already enrolled
  const existing = await db.query.enrollments.findFirst({
    where: and(eq(enrollments.userId, user.id), eq(enrollments.courseId, courseId)),
  });

  if (existing) redirect(`/courses/${courseId}`);

  await db.insert(enrollments).values({
    id: generateId(),
    userId: user.id,
    courseId,
    role: "student",
    status: "active",
  });

  invalidateUserLearningCache(user.id, ["courses", "calendar"], ["courses"]);
  redirect(`/courses/${courseId}`);
}
