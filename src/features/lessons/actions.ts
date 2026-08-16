"use server";

import { db } from "@/server/db";
import { activityCompletion, activities, lessonFlashcards, lessons } from "@/server/db/schema/lessons";
import { and, eq, inArray, or } from "drizzle-orm";
import { z } from 'zod';

import { courseSections } from '@/server/db/schema/courses';
import { files } from '@/server/db/schema/files';
import { logAudit } from '@/server/audit/log';
import { requireUser } from "@/server/auth/session";
import { requireActivityAccess, requireCourseRole } from "@/features/courses/access";
import { invalidateUserLearningCache } from "@/features/learning-cache";
import { generateId } from '@/lib/crypto';
import { deletePrivateFile } from '@/server/storage/local';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export async function completeActivity(activityId: string) {
  try {
    const user = await requireUser();

    // 1. Verify activity exists
    const activity = await db.query.activities.findFirst({
      where: eq(activities.id, activityId),
    });
    if (!activity) {
      return { success: false, error: "Activity not found" };
    }
    if (!['automatic', 'manual', 'participation', 'view'].includes(activity.completionMode ?? 'automatic')) {
      return { success: false, error: 'completion_rule' };
    }
    await requireActivityAccess(user.id, activity.id);

    // 2. Check if already completed
    const existingCompletion = await db.query.activityCompletion.findFirst({
      where: and(
        eq(activityCompletion.activityId, activityId),
        eq(activityCompletion.userId, user.id)
      ),
    });

    if (existingCompletion) {
      return { success: true, message: "Bài học đã được hoàn thành trước đó" };
    }

    // 3. Insert completion record
    const completionId = `comp-${Date.now()}`;
    await db.insert(activityCompletion).values({
      id: completionId,
      userId: user.id,
      activityId,
      status: "complete",
      completedAt: new Date(),
    });

    invalidateUserLearningCache(user.id, ["courses"], ["courses"]);
    return { success: true };
  } catch (error) {
    console.error("Error in completeActivity:", error);
    return { success: false, error: "Lỗi hệ thống khi lưu tiến độ bài học" };
  }
}

export async function completeLessonFormAction(activityId: string, lessonId: string) {
  const result = await completeActivity(activityId);
  if (result.success) {
    revalidatePath(`/lessons/${lessonId}`);
    redirect(`/lessons/${lessonId}`);
  }
}

export async function recordActivityView(activityId: string) {
  const user = await requireUser();
  const activity = await db.select({ id: activities.id, completionMode: activities.completionMode }).from(activities).where(eq(activities.id, activityId)).get();
  if (!activity || activity.completionMode !== 'view') return;
  await requireActivityAccess(user.id, activity.id);
  const existing = await db.select({ id: activityCompletion.id }).from(activityCompletion).where(and(eq(activityCompletion.activityId, activity.id), eq(activityCompletion.userId, user.id))).get();
  if (!existing) await db.insert(activityCompletion).values({ id: generateId(), userId: user.id, activityId: activity.id, status: 'complete', completedAt: new Date() });
  invalidateUserLearningCache(user.id, ['courses'], ['courses']);
}

const deleteLessonSchema = z.object({ lessonId: z.string().trim().min(1).max(64) });

export async function deleteLessonAction(input: unknown) {
  const parsed = deleteLessonSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: 'invalid' };

  const user = await requireUser();
  const lesson = await db.select({ id: lessons.id, activityId: activities.id, courseId: courseSections.courseId, type: activities.type })
    .from(activities)
    .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
    .leftJoin(lessons, eq(lessons.activityId, activities.id))
    .where(or(eq(lessons.id, parsed.data.lessonId), eq(activities.id, parsed.data.lessonId)))
    .get();
  if (!lesson || lesson.type !== 'lesson') return { success: false as const, error: 'not_found' };

  await requireCourseRole(user.id, lesson.courseId, ['teacher']);
  const imageFiles = await db.select({ id: files.id, storageKey: files.storageKey })
    .from(files)
    .innerJoin(lessonFlashcards, eq(lessonFlashcards.imageFileId, files.id))
    .where(eq(lessonFlashcards.lessonId, lesson.id ?? ''))
    .all();

  const orphanedStorageKeys = await db.transaction(async (transaction) => {
    await transaction.delete(activities).where(eq(activities.id, lesson.activityId));
    const candidateIds = imageFiles.map((file) => file.id);
    const remainingReferences = candidateIds.length
      ? await transaction.select({ imageFileId: lessonFlashcards.imageFileId }).from(lessonFlashcards).where(inArray(lessonFlashcards.imageFileId, candidateIds)).all()
      : [];
    const referencedIds = new Set(remainingReferences.map((reference) => reference.imageFileId).filter(Boolean));
    const orphanedFiles = imageFiles.filter((file) => !referencedIds.has(file.id));
    if (orphanedFiles.length) await transaction.delete(files).where(inArray(files.id, orphanedFiles.map((file) => file.id)));
    return orphanedFiles.map((file) => file.storageKey);
  });

  await Promise.allSettled(orphanedStorageKeys.map((storageKey) => deletePrivateFile(storageKey)));
  await logAudit(user.id, 'lesson.deleted', 'lesson', lesson.id ?? lesson.activityId, { activityId: lesson.activityId, courseId: lesson.courseId });
  invalidateUserLearningCache(user.id, ['courses'], ['courses']);
  return { success: true as const, courseId: lesson.courseId };
}
