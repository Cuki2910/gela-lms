import { and, eq } from 'drizzle-orm';

import { db } from '@/server/db';
import { courseGroupMembers } from '@/server/db/schema/courses';
import { quizOverrides } from '@/server/db/schema/quizzes';

export async function getQuizOverrideForUser(quizId: string, userId: string) {
  const individual = await db.query.quizOverrides.findFirst({
    where: and(eq(quizOverrides.quizId, quizId), eq(quizOverrides.userId, userId)),
  });
  if (individual) return individual;

  return db.select({
    id: quizOverrides.id,
    dueDate: quizOverrides.dueDate,
    timeLimit: quizOverrides.timeLimit,
    maxAttempts: quizOverrides.maxAttempts,
  }).from(quizOverrides)
    .innerJoin(courseGroupMembers, eq(quizOverrides.groupId, courseGroupMembers.groupId))
    .where(and(eq(quizOverrides.quizId, quizId), eq(courseGroupMembers.userId, userId)))
    .get();
}
