import { db } from "@/server/db";
import { activities, lessons, activityCompletion } from "@/server/db/schema/lessons";
import { eq, and } from "drizzle-orm";

export async function getLessonDetails(lessonId: string, userId: string) {
  // Try by lesson ID first, then by activityId (course page links use activity IDs)
  let lessonObj = await db.query.lessons.findFirst({
    where: eq(lessons.id, lessonId),
  });
  if (!lessonObj) {
    lessonObj = await db.query.lessons.findFirst({
      where: eq(lessons.activityId, lessonId),
    });
  }
  if (!lessonObj) return null;

  const activity = await db.query.activities.findFirst({
    where: eq(activities.id, lessonObj.activityId),
  });
  if (!activity) return null;

  const completion = await db.query.activityCompletion.findFirst({
    where: and(
      eq(activityCompletion.activityId, activity.id),
      eq(activityCompletion.userId, userId)
    ),
  });

  return {
    ...lessonObj,
    activity,
    completed: !!completion,
  };
}
