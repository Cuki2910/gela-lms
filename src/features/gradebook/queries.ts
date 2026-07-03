import { db } from "@/server/db";
import { quizAttempts, quizzes } from "@/server/db/schema/quizzes";
import { submissions, assignments } from "@/server/db/schema/assignments";
import { courses } from "@/server/db/schema/courses";
import { activities } from "@/server/db/schema/lessons";
import { eq, and } from "drizzle-orm";
import { calculateCourseGrade, GradeEntry } from "./calculator";

import { getOrCreateQuiz } from "../quizzes/queries";
import { getOrCreateAssignment } from "../assignments/queries";

const MOCK_USER_ID = "khang-id";

// Helper to seed sample grades if database contains none
async function ensureSampleGrades() {
  try {
    // Ensure parent quiz and assignment records exist before attempts or submissions
    await getOrCreateQuiz("vocabulary-quiz");
    await getOrCreateAssignment("assign-1");

    const existingAttempt = await db.query.quizAttempts.findFirst({
      where: and(
        eq(quizAttempts.userId, MOCK_USER_ID),
        eq(quizAttempts.status, "submitted")
      ),
    });

    if (!existingAttempt) {
      // 1. Seed a sample completed quiz attempt
      const attemptId = `sample-attempt-${Date.now()}`;
      await db.insert(quizAttempts).values({
        id: attemptId,
        quizId: "vocabulary-quiz",
        userId: MOCK_USER_ID,
        attemptNumber: 1,
        status: "submitted",
        startedAt: new Date(Date.now() - 3600 * 1000),
        finishedAt: new Date(Date.now() - 3000 * 1000),
        score: 100.0,
        pointsEarned: 10.0,
        maxScore: 10.0,
      });

      // 2. Seed a sample graded assignment submission
      const subId = `sample-sub-${Date.now()}`;
      await db.insert(submissions).values({
        id: subId,
        assignmentId: "assign-1",
        userId: MOCK_USER_ID,
        status: "graded",
        textResponse: "Hello Teacher John, this is my pronunciation homework record.",
        submittedAt: new Date(Date.now() - 86400 * 1000),
        grade: 9.0,
        feedback: "Khang phát âm từ vựng rất chuẩn và rõ ràng. Cố gắng phát huy con nhé! 🌟",
        gradedAt: new Date(),
      });
    }
  } catch (err) {
    console.error("Error in ensureSampleGrades:", err);
  }
}

export async function getStudentGradesSummary() {
  await ensureSampleGrades();

  // 1. Fetch courses
  const courseList = await db.query.courses.findMany();

  const summaries = [];

  for (const crs of courseList) {
    const gradeEntries: GradeEntry[] = [];
    const gradedItemsList: Array<{
      id: string;
      name: string;
      type: string;
      score: number;
      maxScore: number;
      percentage: number;
      feedback: string;
    }> = [];

    // 2. Find quiz attempts for this course
    // Fetch quizzes linked to this course
    const quizList = await db.query.quizzes.findMany({
      where: eq(quizzes.visible, true),
    });

    // Filter attempts
    for (const q of quizList) {
      const attempts = await db.query.quizAttempts.findMany({
        where: and(
          eq(quizAttempts.quizId, q.id),
          eq(quizAttempts.userId, MOCK_USER_ID),
          eq(quizAttempts.status, "submitted")
        ),
      });

      attempts.forEach((att) => {
        if (att.score !== null && att.pointsEarned !== null && att.maxScore !== null) {
          gradeEntries.push({
            score: Number(att.pointsEarned),
            maxScore: Number(att.maxScore),
            weight: 40.0, // Quizzes count for 40% weight
          });
          gradedItemsList.push({
            id: att.id,
            name: q.title,
            type: "Trắc nghiệm 🏆",
            score: Number(att.pointsEarned),
            maxScore: Number(att.maxScore),
            percentage: Number(att.score),
            feedback: "Hệ thống tự động chấm điểm.",
          });
        }
      });
    }

    // 3. Find assignment submissions for this course
    const assignmentList = await db.query.assignments.findMany();

    for (const a of assignmentList) {
      // Find activity description
      const act = await db.query.activities.findFirst({
        where: eq(activities.id, a.activityId),
      });

      const subs = await db.query.submissions.findMany({
        where: and(
          eq(submissions.assignmentId, a.id),
          eq(submissions.userId, MOCK_USER_ID),
          eq(submissions.status, "graded")
        ),
      });

      subs.forEach((sub) => {
        if (sub.grade !== null && a.maxGrade !== null) {
          gradeEntries.push({
            score: Number(sub.grade),
            maxScore: Number(a.maxGrade),
            weight: 60.0, // Assignments count for 60% weight
          });
          gradedItemsList.push({
            id: sub.id,
            name: act?.title || "Bài tập về nhà",
            type: "Tự luận 📝",
            score: Number(sub.grade),
            maxScore: Number(a.maxGrade),
            percentage: (Number(sub.grade) / Number(a.maxGrade)) * 100,
            feedback: sub.feedback || "Tuyệt vời!",
          });
        }
      });
    }

    // Calculate course final results
    const calculated = calculateCourseGrade(gradeEntries);

    if (gradeEntries.length > 0) {
      summaries.push({
        courseId: crs.id,
        courseTitle: crs.title,
        ...calculated,
        items: gradedItemsList,
      });
    }
  }

  return summaries;
}
