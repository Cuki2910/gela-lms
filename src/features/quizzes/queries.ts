import { db } from "@/server/db";
import { quizzes, questions, quizAttempts, quizResponses } from "@/server/db/schema/quizzes";
import { eq, and } from "drizzle-orm";

export async function getQuizDetails(quizId: string) {
  // Try by quiz ID first, then by activityId (course page links use activity IDs)
  let quiz = await db.query.quizzes.findFirst({
    where: eq(quizzes.id, quizId),
  });
  if (!quiz) {
    quiz = await db.query.quizzes.findFirst({
      where: eq(quizzes.activityId, quizId),
    });
  }
  if (!quiz) return null;

  const quizQuestions = await db.query.questions.findMany({
    where: eq(questions.quizId, quiz.id),
    orderBy: (questions, { asc }) => [asc(questions.sortOrder)],
  });

  const questionIds = quizQuestions.map(q => q.id);
  const options = questionIds.length > 0 ? await db.query.questionOptions.findMany({
    where: (options, { inArray }) => inArray(options.questionId, questionIds),
    orderBy: (options, { asc }) => [asc(options.sortOrder)],
  }) : [];

  return {
    ...quiz,
    questions: quizQuestions.map(q => ({
      ...q,
      options: options.filter(o => o.questionId === q.id),
    })),
  };
}

export async function getActiveAttempt(quizId: string, userId: string) {
  const attempt = await db.query.quizAttempts.findFirst({
    where: and(
      eq(quizAttempts.quizId, quizId),
      eq(quizAttempts.userId, userId),
      eq(quizAttempts.status, "in_progress")
    ),
  });
  if (attempt) return attempt;

  const quiz = await db.query.quizzes.findFirst({
    where: eq(quizzes.activityId, quizId),
  });
  if (!quiz) return null;

  return await db.query.quizAttempts.findFirst({
    where: and(
      eq(quizAttempts.quizId, quiz.id),
      eq(quizAttempts.userId, userId),
      eq(quizAttempts.status, "in_progress")
    ),
  });
}

export async function getAttemptDetails(attemptId: string) {
  const attempt = await db.query.quizAttempts.findFirst({
    where: eq(quizAttempts.id, attemptId),
  });
  if (!attempt) return null;

  const responses = await db.query.quizResponses.findMany({
    where: eq(quizResponses.attemptId, attemptId),
  });

  return {
    ...attempt,
    responses,
  };
}
