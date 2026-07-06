"use server";

import { db } from "@/server/db";
import { questions, quizAttempts, quizResponses, quizzes } from "@/server/db/schema/quizzes";
import { activityCompletion } from "@/server/db/schema/lessons";
import { eq, and, inArray } from "drizzle-orm";
import { gradeResponse } from "./grader";
import { requireUser } from "@/server/auth/session";
import { getCourseIdForActivity, requireCourseAccess } from "@/features/courses/access";
import { invalidateUserLearningCache } from "@/features/learning-cache";

import { getQuizDetails, getActiveAttempt } from "./queries";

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
      const courseId = await getCourseIdForActivity(quiz.activityId);
      if (!courseId) return { success: false, error: "Quiz not found" };
      await requireCourseAccess(user.id, courseId);
    }

    // 2. Check if there is already an active attempt
    const activeAttempt = await getActiveAttempt(quiz.id, user.id);
    if (activeAttempt) {
      return { success: true, attemptId: activeAttempt.id };
    }

    // 3. Count completed attempts
    const pastAttempts = await db.query.quizAttempts.findMany({
      where: and(
        eq(quizAttempts.quizId, quiz.id),
        eq(quizAttempts.userId, user.id),
        eq(quizAttempts.status, "submitted")
      ),
    });

    if (quiz.maxAttempts && quiz.maxAttempts > 0 && pastAttempts.length >= quiz.maxAttempts) {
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

    return { success: true, attemptId };
  } catch (error) {
    console.error("Error in startQuizAttempt:", error);
    return { success: false, error: "Lỗi hệ thống khi bắt đầu làm bài" };
  }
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

    const questionRows = await db.query.questions.findMany({
      where: eq(questions.quizId, attempt.quizId),
    });
    const allowedQuestionIds = new Set(questionRows.map((question) => question.id));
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
    for (const question of quizDetails.questions) {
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

    if (quizDetails.activityId) {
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
      passed: finalScore >= (quizDetails.passingGrade || 50.0),
    };
  } catch (error) {
    console.error("Error in submitQuizAttempt:", error);
    return { success: false, error: "Lỗi hệ thống khi nộp bài" };
  }
}
