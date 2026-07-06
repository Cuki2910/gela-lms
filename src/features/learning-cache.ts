import "server-only";

import { revalidateTag } from "next/cache";

export const COURSES_TAG = "courses";
export const GRADES_TAG = "grades";
export const CALENDAR_TAG = "calendar";

export type LearningCachePart = "courses" | "grades" | "calendar";

export function userCoursesTag(userId: string) {
  return `user:${userId}:courses`;
}

export function userGradesTag(userId: string) {
  return `user:${userId}:grades`;
}

export function userCalendarTag(userId: string) {
  return `user:${userId}:calendar`;
}

function userTag(userId: string, part: LearningCachePart) {
  if (part === "courses") return userCoursesTag(userId);
  if (part === "grades") return userGradesTag(userId);
  return userCalendarTag(userId);
}

function broadTag(part: LearningCachePart) {
  if (part === "courses") return COURSES_TAG;
  if (part === "grades") return GRADES_TAG;
  return CALENDAR_TAG;
}

export function invalidateUserLearningCache(
  userId: string,
  userParts: LearningCachePart[],
  broadParts: LearningCachePart[] = []
) {
  for (const part of userParts) {
    revalidateTag(userTag(userId, part), { expire: 0 });
  }

  for (const part of broadParts) {
    revalidateTag(broadTag(part), { expire: 0 });
  }
}
