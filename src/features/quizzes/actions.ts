"use server";

import { db } from "@/server/db";
import { questions, quizAttempts, quizOverrides, quizResponses, quizzes } from "@/server/db/schema/quizzes";
import { courseGroups, enrollments } from '@/server/db/schema/courses';
import { activityCompletion } from "@/server/db/schema/lessons";
import { eq, and, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { gradeResponse } from "./grader";
import { requireUser } from "@/server/auth/session";
import { getCourseIdForActivity, requireActivityAccess, requireCourseRole } from "@/features/courses/access";
import { invalidateUserLearningCache } from "@/features/learning-cache";
import { parseDateTimeLocal } from '@/lib/date-time';
import { logAudit } from '@/server/audit/log';

import { getQuizDetails, getActiveAttempt } from "./queries";
import { isPassingQuizScore } from './completion';
import { getQuizAttemptQuestions } from './attempt-order';
import { getQuizOverrideForUser } from './overrides';
import { generateId } from '@/lib/crypto';

const QUIZ_GRACE_PERIOD_MS = 60_000; // network/latency buffer past the hard deadline

function isAttemptExpired(startedAt: Date, timeLimitSec: number | null, now = Date.now()) {
  if (!timeLimitSec) return false; // unlimited time
  return now > startedAt.getTime() + timeLimitSec * 1000 + QUIZ_GRACE_PERIOD_MS;
}

async function getOwnedInProgressAttempt(attemptId: string, userId: string) {
  return db.query.quizAttempts.findFirst({
    where: and(
      eq(quizAttempts.id, attemptId),
      eq(quizAttempts.userId, userId),
      eq(quizAttempts.status, "in_progress")
    ),
  });
}

export async function startQuizAttempt(quizId: string) {
  try {
    const user = await requireUser();

    // 1. Resolve quiz (by quiz ID or activityId)
    let quiz = await db.query.quizzes.findFirst({
      where: eq(quizzes.id, quizId),
    });
    if (!quiz) {
      quiz = await db.query.quizzes.findFirst({
        where: eq(quizzes.activityId, quizId),
      });
    }
    if (!quiz) {
      return { success: false, error: "Quiz not found" };
    }
    if (quiz.activityId) {
      await requireActivityAccess(user.id, quiz.activityId);
    }
    const override = await getQuizOverrideForUser(quiz.id, user.id);
    const dueDate = override?.dueDate ?? quiz.dueDate;
    const maxAttempts = override?.maxAttempts ?? quiz.maxAttempts;
    if (quiz.openDate && quiz.openDate > new Date()) return { success: false, error: 'Quiz is not open yet' };
    if (dueDate && dueDate <= new Date()) return { success: false, error: "Quiz deadline has passed" };

    // 2. Check if there is already an active attempt
    const activeAttempt = await getActiveAttempt(quiz.id, user.id);
    if (activeAttempt) {
      const activeTimeLimit = override?.timeLimit ?? quiz.timeLimit;
      if (!isAttemptExpired(activeAttempt.startedAt, activeTimeLimit)) {
        return { success: true, attemptId: activeAttempt.id };
      }

      // Expired attempts cannot accept more answers, but their saved answers still need grading.
      const expiredResult = await submitQuizAttempt(activeAttempt.id);
      if (!expiredResult.success) {
        return { success: false, error: expiredResult.error ?? "Unable to close expired attempt" };
      }
    }

    // 3. Count completed attempts
    const pastAttempts = await db.query.quizAttempts.findMany({
      where: and(
        eq(quizAttempts.quizId, quiz.id),
        eq(quizAttempts.userId, user.id),
        eq(quizAttempts.status, "submitted")
      ),
    });

    if (maxAttempts && maxAttempts > 0 && pastAttempts.length >= maxAttempts) {
      return { success: false, error: "Bé đã hết số lượt làm bài cho phép!" };
    }

    // 4. Create new attempt
    const attemptId = `attempt-${Date.now()}`;
    await db.insert(quizAttempts).values({
      id: attemptId,
      quizId: quiz.id,
      userId: user.id,
      attemptNumber: pastAttempts.length + 1,
      status: "in_progress",
      startedAt: new Date(),
    });
    const quizDetails = await getQuizDetails(quiz.id);
    const attemptQuestions = getQuizAttemptQuestions(quizDetails?.questions ?? [], attemptId, quiz.randomQuestionCount, quiz.shuffleOptions);
    await logAudit(user.id, 'quiz.attempt_started', 'quiz_attempt', attemptId, {
      quizId: quiz.id,
      questionIds: attemptQuestions.map((question) => question.id),
      optionIds: Object.fromEntries(attemptQuestions.map((question) => [question.id, question.options.map((option) => option.id)])),
    });

    return { success: true, attemptId };
  } catch (error) {
    console.error("Error in startQuizAttempt:", error);
    return { success: false, error: "Lỗi hệ thống khi bắt đầu làm bài" };
  }
}

export async function startQuizAttemptFormAction(quizId: string) {
  const result = await startQuizAttempt(quizId);
  if (result.success && result.attemptId) {
    redirect(`/quizzes/${quizId}/attempt`);
  }
}

const quizSettingsSchema = z.object({
  quizId: z.string().trim().min(1),
  openDate: z.string().trim(),
  dueDate: z.string().trim(),
  timeLimit: z.coerce.number().int().min(0).max(86_400),
  maxAttempts: z.coerce.number().int().min(0).max(100),
  gradingMethod: z.enum(['highest', 'latest', 'average']),
  navigationMode: z.enum(['free', 'sequential']),
  feedbackVisibility: z.enum(['immediately', 'after_close', 'after_release']),
  randomQuestionCount: z.coerce.number().int().min(0).max(1_000),
  shuffleOptions: z.enum(['true', 'false']),
});

export async function setQuizSettingsAction(formData: FormData) {
  const parsed = quizSettingsSchema.safeParse({
    quizId: formData.get('quizId'),
    openDate: formData.get('openDate'),
    dueDate: formData.get('dueDate'),
    timeLimit: formData.get('timeLimit'),
    maxAttempts: formData.get('maxAttempts'),
    gradingMethod: formData.get('gradingMethod'),
    navigationMode: formData.get('navigationMode'),
    feedbackVisibility: formData.get('feedbackVisibility'),
    randomQuestionCount: formData.get('randomQuestionCount'),
    shuffleOptions: formData.get('shuffleOptions'),
  });
  if (!parsed.success) return;

  const user = await requireUser();
  const { quizId } = parsed.data;
  const openDate = parsed.data.openDate ? parseDateTimeLocal(parsed.data.openDate, user.timezone) : null;
  const dueDate = parsed.data.dueDate ? parseDateTimeLocal(parsed.data.dueDate, user.timezone) : null;
  if ((openDate && Number.isNaN(openDate.getTime())) || (dueDate && Number.isNaN(dueDate.getTime())) || (openDate && dueDate && openDate >= dueDate)) return;
  const quiz = await db.select({ id: quizzes.id, activityId: quizzes.activityId }).from(quizzes).where(eq(quizzes.id, quizId)).get();
  const courseId = quiz?.activityId ? await getCourseIdForActivity(quiz.activityId) : null;
  if (!quiz || !courseId) return;
  await requireCourseRole(user.id, courseId, ['teacher'], 'quiz.write');
  const activeAttempt = await db.query.quizAttempts.findFirst({ where: and(eq(quizAttempts.quizId, quiz.id), eq(quizAttempts.status, 'in_progress')) });
  if (activeAttempt) return;
  await db.update(quizzes).set({
    openDate,
    dueDate,
    timeLimit: parsed.data.timeLimit || null,
    maxAttempts: parsed.data.maxAttempts || null,
    gradingMethod: parsed.data.gradingMethod,
    navigationMode: parsed.data.navigationMode,
    feedbackVisibility: parsed.data.feedbackVisibility,
    randomQuestionCount: parsed.data.randomQuestionCount,
    shuffleOptions: parsed.data.shuffleOptions === 'true',
    updatedAt: new Date(),
  }).where(eq(quizzes.id, quiz.id));
  invalidateUserLearningCache(user.id, ['calendar', 'courses'], ['calendar', 'courses']);
  await logAudit(user.id, 'quiz.settings_updated', 'quiz', quiz.id, parsed.data);
  revalidatePath(`/quizzes/${quiz.id}`);
}

const quizOverrideSchema = z.object({
  quizId: z.string().trim().min(1),
  targetType: z.enum(['user', 'group']),
  targetId: z.string().trim().min(1),
  dueDate: z.string().trim(),
  timeLimit: z.coerce.number().int().min(0).max(86_400),
  maxAttempts: z.coerce.number().int().min(0).max(100),
});

export async function saveQuizOverrideAction(formData: FormData) {
  const parsed = quizOverrideSchema.safeParse({
    quizId: formData.get('quizId'), targetType: formData.get('targetType'), targetId: formData.get('targetId'),
    dueDate: formData.get('dueDate'), timeLimit: formData.get('timeLimit'), maxAttempts: formData.get('maxAttempts'),
  });
  if (!parsed.success) return;
  const user = await requireUser();
  const dueDate = parsed.data.dueDate ? parseDateTimeLocal(parsed.data.dueDate, user.timezone) : null;
  if (dueDate && Number.isNaN(dueDate.getTime())) return;
  const quiz = await db.select({ id: quizzes.id, activityId: quizzes.activityId }).from(quizzes).where(eq(quizzes.id, parsed.data.quizId)).get();
  const courseId = quiz?.activityId ? await getCourseIdForActivity(quiz.activityId) : null;
  if (!quiz || !courseId) return;
  await requireCourseRole(user.id, courseId, ['teacher'], 'quiz.write');
  const targetExists = parsed.data.targetType === 'group'
    ? await db.select({ id: courseGroups.id }).from(courseGroups).where(and(eq(courseGroups.id, parsed.data.targetId), eq(courseGroups.courseId, courseId))).get()
    : await db.select({ id: enrollments.id }).from(enrollments).where(and(eq(enrollments.userId, parsed.data.targetId), eq(enrollments.courseId, courseId))).get();
  if (!targetExists) return;
  const values = { dueDate, timeLimit: parsed.data.timeLimit || null, maxAttempts: parsed.data.maxAttempts || null, updatedAt: new Date() };
  const existing = await db.query.quizOverrides.findFirst({ where: and(eq(quizOverrides.quizId, quiz.id), parsed.data.targetType === 'group' ? eq(quizOverrides.groupId, parsed.data.targetId) : eq(quizOverrides.userId, parsed.data.targetId)) });
  if (existing) await db.update(quizOverrides).set(values).where(eq(quizOverrides.id, existing.id));
  else await db.insert(quizOverrides).values({ id: generateId(), quizId: quiz.id, userId: parsed.data.targetType === 'user' ? parsed.data.targetId : null, groupId: parsed.data.targetType === 'group' ? parsed.data.targetId : null, createdBy: user.id, ...values });
  await logAudit(user.id, 'quiz.override_saved', 'quiz', quiz.id, { ...parsed.data, dueDate: dueDate?.toISOString() ?? null });
  revalidatePath(`/quizzes/${quiz.id}`);
}

export async function saveQuizResponses(
  attemptId: string,
  responses: Array<{ questionId: string; selectedOptionIds?: string[]; textResponse?: string }>
) {
  try {
    const user = await requireUser();
    const attempt = await getOwnedInProgressAttempt(attemptId, user.id);
    if (!attempt) {
      return { success: false, error: "Invalid or submitted attempt" };
    }

    const quiz = await db.query.quizzes.findFirst({
      where: eq(quizzes.id, attempt.quizId),
      columns: { timeLimit: true },
    });
    const override = await getQuizOverrideForUser(attempt.quizId, user.id);
    if (isAttemptExpired(attempt.startedAt, override?.timeLimit ?? quiz?.timeLimit ?? null)) {
      return { success: false, error: "Đã hết thời gian làm bài, không thể lưu thêm câu trả lời" };
    }

    const quizDetails = await getQuizDetails(attempt.quizId);
    const allowedQuestionIds = new Set(getQuizAttemptQuestions(quizDetails?.questions ?? [], attempt.id, quizDetails?.randomQuestionCount ?? null, quizDetails?.shuffleOptions ?? null).map((question) => question.id));
    if (responses.some((resp) => !allowedQuestionIds.has(resp.questionId))) {
      return { success: false, error: "Invalid question" };
    }

    for (const resp of responses) {
      // Find if response exists
      const existingResp = await db.query.quizResponses.findFirst({
        where: and(
          eq(quizResponses.attemptId, attemptId),
          eq(quizResponses.questionId, resp.questionId)
        ),
      });

      const selectedOptionIdsStr = resp.selectedOptionIds ? resp.selectedOptionIds.join(",") : null;

      if (existingResp) {
        // Update
        await db
          .update(quizResponses)
          .set({
            selectedOptionIds: selectedOptionIdsStr,
            textResponse: resp.textResponse || null,
          })
          .where(eq(quizResponses.id, existingResp.id));
      } else {
        // Insert
        const responseId = `resp-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        await db.insert(quizResponses).values({
          id: responseId,
          attemptId,
          questionId: resp.questionId,
          selectedOptionIds: selectedOptionIdsStr,
          textResponse: resp.textResponse || null,
        });
      }
    }
    return { success: true };
  } catch (error) {
    console.error("Error in saveQuizResponses:", error);
    return { success: false, error: "Lỗi lưu câu trả lời" };
  }
}

export async function submitQuizAttempt(attemptId: string) {
  try {
    const user = await requireUser();
    const attempt = await getOwnedInProgressAttempt(attemptId, user.id);

    if (!attempt) {
      return { success: false, error: "Lượt làm bài không hợp lệ hoặc đã nộp" };
    }

    // An expired attempt must still be finalized with its already-saved answers.

    // 2. Fetch quiz details (questions & correct options)
    const quizDetails = await getQuizDetails(attempt.quizId);
    if (!quizDetails) {
      return { success: false, error: "Không tìm thấy dữ liệu đề thi" };
    }

    // 3. Fetch existing student answers
    const studentResponses = await db.query.quizResponses.findMany({
      where: and(
        eq(quizResponses.attemptId, attemptId),
        inArray(quizResponses.questionId, quizDetails.questions.map((question) => question.id))
      ),
    });

    let totalPointsEarned = 0;
    let maxPointsPossible = 0;

    // 4. Grade each question
    const attemptQuestions = getQuizAttemptQuestions(quizDetails.questions, attempt.id, quizDetails.randomQuestionCount, quizDetails.shuffleOptions);
    for (const question of attemptQuestions) {
      maxPointsPossible += question.points || 1.0;

      const response = studentResponses.find((r) => r.questionId === question.id);
      
      if (!response) {
        // No answer submitted
        continue;
      }

      // Format response structure for grader
      const formattedResponse = {
        questionId: question.id,
        selectedOptionIds: response.selectedOptionIds ? response.selectedOptionIds.split(",") : [],
        textResponse: response.textResponse || undefined,
      };

      const options = question.options.map((opt) => ({
        id: opt.id,
        questionId: opt.questionId,
        text: opt.text,
        isCorrect: opt.isCorrect || false,
      }));

      // Grade using pure auto grader helper
      const gradeResult = gradeResponse(
        { id: question.id, type: question.type, points: question.points || 1.0 },
        options,
        formattedResponse
      );

      totalPointsEarned += gradeResult.pointsEarned;

      // Update response grade status in db
      await db
        .update(quizResponses)
        .set({
          isCorrect: gradeResult.isCorrect,
          pointsEarned: gradeResult.pointsEarned,
        })
        .where(eq(quizResponses.id, response.id));
    }

    // 5. Compute final attempt statistics
    const finalScore = maxPointsPossible > 0 ? (totalPointsEarned / maxPointsPossible) * 100 : 0;

    await db
      .update(quizAttempts)
      .set({
        status: "submitted",
        finishedAt: new Date(),
        score: finalScore,
        pointsEarned: totalPointsEarned,
        maxScore: maxPointsPossible,
      })
      .where(eq(quizAttempts.id, attemptId));

    if (quizDetails.activityId && isPassingQuizScore(finalScore, quizDetails.passingGrade)) {
      const existingCompletion = await db.query.activityCompletion.findFirst({
        where: and(
          eq(activityCompletion.activityId, quizDetails.activityId),
          eq(activityCompletion.userId, user.id)
        ),
      });
      if (!existingCompletion) {
        await db.insert(activityCompletion).values({
          id: `comp-${attemptId}`,
          userId: user.id,
          activityId: quizDetails.activityId,
          status: "complete",
          completedAt: new Date(),
        });
      }
    }

    invalidateUserLearningCache(user.id, ["grades", "courses"], ["courses"]);
    return {
      success: true,
      score: finalScore,
      pointsEarned: totalPointsEarned,
      maxScore: maxPointsPossible,
      passed: isPassingQuizScore(finalScore, quizDetails.passingGrade),
      receiptId: attemptId,
    };
  } catch (error) {
    console.error("Error in submitQuizAttempt:", error);
    return { success: false, error: "Lỗi hệ thống khi nộp bài" };
  }
}

const gradeEssaySchema = z.object({
  responseId: z.string().trim().min(1),
  pointsEarned: z.coerce.number().finite().min(0),
});

export async function gradeQuizEssayResponse(formData: FormData) {
  const parsed = gradeEssaySchema.safeParse({
    responseId: formData.get("responseId"),
    pointsEarned: formData.get("pointsEarned"),
  });
  if (!parsed.success) return;

  const user = await requireUser();
  const row = await db.select({
    responseId: quizResponses.id,
    attemptId: quizAttempts.id,
    studentId: quizAttempts.userId,
    status: quizAttempts.status,
    activityId: quizzes.activityId,
    quizId: quizzes.id,
    passingGrade: quizzes.passingGrade,
    questionType: questions.type,
    questionPoints: questions.points,
  }).from(quizResponses)
    .innerJoin(quizAttempts, eq(quizResponses.attemptId, quizAttempts.id))
    .innerJoin(questions, eq(quizResponses.questionId, questions.id))
    .innerJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
    .where(eq(quizResponses.id, parsed.data.responseId))
    .get();
  if (!row || row.status !== "submitted" || row.questionType !== "essay" || !row.activityId) {
    return;
  }

  const courseId = await getCourseIdForActivity(row.activityId);
  if (!courseId) return;
  await requireCourseRole(user.id, courseId, ["teacher"], "quiz.write");

  const maxPoints = row.questionPoints ?? 1;
  if (parsed.data.pointsEarned > maxPoints) return;

  await db.update(quizResponses).set({
    isCorrect: parsed.data.pointsEarned === maxPoints,
    pointsEarned: parsed.data.pointsEarned,
  }).where(eq(quizResponses.id, row.responseId));

  const [questionRows, responseRows] = await Promise.all([
    db.query.questions.findMany({ where: eq(questions.quizId, row.quizId) }),
    db.query.quizResponses.findMany({ where: eq(quizResponses.attemptId, row.attemptId) }),
  ]);
  const maxScore = questionRows.reduce((total, question) => total + (question.points ?? 1), 0);
  const pointsEarned = responseRows.reduce((total, response) => total + (response.pointsEarned ?? 0), 0);
  const score = maxScore > 0 ? (pointsEarned / maxScore) * 100 : 0;
  await db.update(quizAttempts).set({ score, pointsEarned, maxScore }).where(eq(quizAttempts.id, row.attemptId));
  if (isPassingQuizScore(score, row.passingGrade)) {
    const completion = await db.query.activityCompletion.findFirst({
      where: and(eq(activityCompletion.activityId, row.activityId), eq(activityCompletion.userId, row.studentId)),
    });
    if (!completion) {
      await db.insert(activityCompletion).values({
        id: `comp-${row.attemptId}`,
        userId: row.studentId,
        activityId: row.activityId,
        status: "complete",
        completedAt: new Date(),
      });
    }
  }
  invalidateUserLearningCache(row.studentId, ["grades", "courses"], ["courses"]);
  await logAudit(user.id, "quiz.essay_graded", "quiz_response", row.responseId, {
    attemptId: row.attemptId,
    pointsEarned: parsed.data.pointsEarned,
    maxPoints,
  });
  revalidatePath(`/quizzes/${row.quizId}`);
  return;
}
