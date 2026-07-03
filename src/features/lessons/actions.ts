"use server";

import { db } from "@/server/db";
import { activityCompletion, activities } from "@/server/db/schema/lessons";
import { and, eq } from "drizzle-orm";

const MOCK_USER_ID = "khang-id";

export async function completeActivity(activityId: string) {
  try {
    // 1. Verify activity exists
    const activity = await db.query.activities.findFirst({
      where: eq(activities.id, activityId),
    });
    if (!activity) {
      return { success: false, error: "Activity not found" };
    }

    // 2. Check if already completed
    const existingCompletion = await db.query.activityCompletion.findFirst({
      where: and(
        eq(activityCompletion.activityId, activityId),
        eq(activityCompletion.userId, MOCK_USER_ID)
      ),
    });

    if (existingCompletion) {
      return { success: true, message: "Bài học đã được hoàn thành trước đó" };
    }

    // 3. Insert completion record
    const completionId = `comp-${Date.now()}`;
    await db.insert(activityCompletion).values({
      id: completionId,
      userId: MOCK_USER_ID,
      activityId,
      status: "complete",
      completedAt: new Date(),
    });

    return { success: true };
  } catch (error) {
    console.error("Error in completeActivity:", error);
    return { success: false, error: "Lỗi hệ thống khi lưu tiến độ bài học" };
  }
}
