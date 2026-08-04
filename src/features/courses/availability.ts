import 'server-only';

import { and, eq } from 'drizzle-orm';

import { db } from '@/server/db';
import { assignments, submissions } from '@/server/db/schema/assignments';
import { activities, activityCompletion } from '@/server/db/schema/lessons';
import { quizAttempts, quizzes } from '@/server/db/schema/quizzes';
import { users } from '@/server/db/schema/users';

type ActivityAvailability = typeof activities.$inferSelect;
export type ActivityAvailabilityProfile = Pick<typeof users.$inferSelect, 'roleId' | 'campusId' | 'status'>;

export async function getActivityAvailabilityProfile(userId: string): Promise<ActivityAvailabilityProfile | null> {
  return (await db
    .select({ roleId: users.roleId, campusId: users.campusId, status: users.status })
    .from(users)
    .where(eq(users.id, userId))
    .get()) ?? null;
}

export async function isActivityAvailable(
  activity: ActivityAvailability,
  userId: string,
  now = new Date(),
  availabilityProfile?: ActivityAvailabilityProfile | null,
) {
  if (!activity.visible || (activity.availableFrom && activity.availableFrom > now) || (activity.availableUntil && activity.availableUntil <= now)) return false;
  if (activity.profileField && activity.profileValue) {
    const profile = availabilityProfile ?? await getActivityAvailabilityProfile(userId);
    if (!profile || !['roleId', 'campusId', 'status'].includes(activity.profileField) || (profile[activity.profileField as keyof ActivityAvailabilityProfile] ?? '') !== activity.profileValue) return false;
  }
  if (!activity.prerequisiteActivityId) return true;
  const completed = await db.select({ id: activityCompletion.id }).from(activityCompletion).where(and(eq(activityCompletion.userId, userId), eq(activityCompletion.activityId, activity.prerequisiteActivityId))).get();
  if (!completed) return false;
  if (activity.minimumScore === null || activity.minimumScore === undefined) return true;
  const prerequisite = await db.select({ id: activities.id }).from(activities).where(eq(activities.id, activity.prerequisiteActivityId)).get();
  if (!prerequisite) return false;
  const assignment = await db.select({ id: assignments.id }).from(assignments).where(eq(assignments.activityId, prerequisite.id)).get();
  if (assignment) {
    const submission = await db.select({ grade: submissions.grade }).from(submissions).where(and(eq(submissions.assignmentId, assignment.id), eq(submissions.userId, userId), eq(submissions.status, 'graded'))).get();
    return (submission?.grade ?? -1) >= activity.minimumScore;
  }
  const quiz = await db.select({ id: quizzes.id }).from(quizzes).where(eq(quizzes.activityId, prerequisite.id)).get();
  if (quiz) {
    const attempt = await db.select({ score: quizAttempts.score }).from(quizAttempts).where(and(eq(quizAttempts.quizId, quiz.id), eq(quizAttempts.userId, userId), eq(quizAttempts.status, 'submitted'))).get();
    return (attempt?.score ?? -1) >= activity.minimumScore;
  }
  return false;
}
