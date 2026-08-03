import { db } from "@/server/db";
import { quizzes, questions, quizAttempts, quizResponses } from "@/server/db/schema/quizzes";
import { eq, and, desc, isNull } from "drizzle-orm";

import { activities } from '@/server/db/schema/lessons';
import { users } from '@/server/db/schema/users';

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

  const activity = quiz.activityId
    ? await db.query.activities.findFirst({ where: eq(activities.id, quiz.activityId) })
    : null;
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
    activity,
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

export async function getAttemptDetails(attemptId: string, userId: string) {
  const attempt = await db.query.quizAttempts.findFirst({
    where: and(eq(quizAttempts.id, attemptId), eq(quizAttempts.userId, userId)),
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

export async function getSubmittedQuizReview(quizId: string, userId: string) {
  const quiz = await getQuizDetails(quizId);
  if (!quiz) return null;

  const submittedAttempts = await db.query.quizAttempts.findMany({
    where: and(
      eq(quizAttempts.quizId, quiz.id),
      eq(quizAttempts.userId, userId),
      eq(quizAttempts.status, "submitted")
    ),
    orderBy: [desc(quizAttempts.finishedAt), desc(quizAttempts.startedAt)],
  });
  const latestAttempt = submittedAttempts[0];
  if (!latestAttempt) return null;
  const attempt = quiz.gradingMethod === 'highest'
    ? submittedAttempts.reduce((best, candidate) => (candidate.score ?? -1) > (best.score ?? -1) ? candidate : best, latestAttempt)
    : quiz.gradingMethod === 'average'
      ? {
          ...latestAttempt,
          score: submittedAttempts.reduce((total, candidate) => total + (candidate.score ?? 0), 0) / submittedAttempts.length,
          pointsEarned: submittedAttempts.reduce((total, candidate) => total + (candidate.pointsEarned ?? 0), 0) / submittedAttempts.length,
          maxScore: submittedAttempts.reduce((total, candidate) => total + (candidate.maxScore ?? 0), 0) / submittedAttempts.length,
        }
      : latestAttempt;

  const responses = await db.query.quizResponses.findMany({
    where: eq(quizResponses.attemptId, attempt.id),
  });
  const responseByQuestion = new Map(responses.map((response) => [response.questionId, response]));

  return {
    quiz,
    attempt,
    submittedCount: submittedAttempts.length,
    questions: quiz.questions.map((question) => {
      const response = responseByQuestion.get(question.id);
      const selectedIds = new Set(response?.selectedOptionIds ? response.selectedOptionIds.split(",") : []);
      const selectedOptions = question.options.filter((option) => selectedIds.has(option.id));
      const correctOptions = question.options.filter((option) => option.isCorrect);

      return {
        id: question.id,
        text: question.text,
        type: question.type,
        points: question.points ?? 1,
        explanation: question.explanation,
        selectedAnswer: selectedOptions.length > 0
          ? selectedOptions.map((option) => option.text).join(", ")
          : response?.textResponse || "Chưa trả lời",
        correctAnswer: correctOptions.length > 0
          ? correctOptions.map((option) => option.text).join(", ")
          : "Giáo viên chấm",
        isCorrect: response?.isCorrect ?? false,
        pointsEarned: response?.pointsEarned ?? 0,
      };
    }),
  };
}


export async function getQuizManualGradingQueue(quizId: string) {
  return db.select({
    responseId: quizResponses.id,
    attemptId: quizAttempts.id,
    questionId: questions.id,
    questionText: questions.text,
    questionPoints: questions.points,
    textResponse: quizResponses.textResponse,
    studentName: users.name,
    studentEmail: users.email,
  }).from(quizResponses)
    .innerJoin(quizAttempts, eq(quizResponses.attemptId, quizAttempts.id))
    .innerJoin(questions, eq(quizResponses.questionId, questions.id))
    .innerJoin(users, eq(quizAttempts.userId, users.id))
    .where(and(
      eq(quizAttempts.quizId, quizId),
      eq(quizAttempts.status, "submitted"),
      eq(questions.type, "essay"),
      isNull(quizResponses.isCorrect)
    ))
    .orderBy(desc(quizAttempts.finishedAt))
    .all();
}
