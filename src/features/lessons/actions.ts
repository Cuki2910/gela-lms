"use server";

import { db } from "@/server/db";
import { activityCompletion, activities } from "@/server/db/schema/lessons";
import { and, eq } from "drizzle-orm";

import { requireUser } from "@/server/auth/session";
import { requireActivityAccess } from "@/features/courses/access";
import { invalidateUserLearningCache } from "@/features/learning-cache";
import { generateId } from '@/lib/crypto';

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

export async function recordActivityView(activityId: string) {
  const user = await requireUser();
  const activity = await db.select({ id: activities.id, completionMode: activities.completionMode }).from(activities).where(eq(activities.id, activityId)).get();
  if (!activity || activity.completionMode !== 'view') return;
  await requireActivityAccess(user.id, activity.id);
  const existing = await db.select({ id: activityCompletion.id }).from(activityCompletion).where(and(eq(activityCompletion.activityId, activity.id), eq(activityCompletion.userId, user.id))).get();
  if (!existing) await db.insert(activityCompletion).values({ id: generateId(), userId: user.id, activityId: activity.id, status: 'complete', completedAt: new Date() });
  invalidateUserLearningCache(user.id, ['courses'], ['courses']);
}
