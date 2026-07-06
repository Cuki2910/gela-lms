"use server";

import { db } from "@/server/db";
import { activityCompletion, activities } from "@/server/db/schema/lessons";
import { and, eq } from "drizzle-orm";

import { requireUser } from "@/server/auth/session";
import { getCourseIdForActivity, requireCourseAccess } from "@/features/courses/access";
import { invalidateUserLearningCache } from "@/features/learning-cache";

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
    const courseId = await getCourseIdForActivity(activity.id);
    if (!courseId) {
      return { success: false, error: "Activity not found" };
    }
    await requireCourseAccess(user.id, courseId);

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
