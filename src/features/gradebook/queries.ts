import { db } from "@/server/db";
import { quizAttempts, quizzes } from "@/server/db/schema/quizzes";
import { submissions } from "@/server/db/schema/assignments";
import { courses, courseSections, enrollments } from "@/server/db/schema/courses";
import { activities } from "@/server/db/schema/lessons";
import { eq, and } from "drizzle-orm";
import { calculateCourseGrade, GradeEntry } from "./calculator";

export async function getStudentGradesSummary(userId: string) {
  const enrolled = await db.query.enrollments.findMany({
    where: and(eq(enrollments.userId, userId), eq(enrollments.status, "active")),
  });

  const summaries = [];

  for (const enrollment of enrolled) {
    const crs = await db.query.courses.findFirst({
      where: eq(courses.id, enrollment.courseId),
    });
    if (!crs) continue;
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

    const sections = await db.query.courseSections.findMany({
      where: eq(courseSections.courseId, crs.id),
    });
    const sectionIds = new Set(sections.map((s) => s.id));
    const courseActivities = await db.query.activities.findMany();
    const activityIds = new Set(courseActivities.filter((a) => sectionIds.has(a.sectionId)).map((a) => a.id));

    // Find quiz attempts for this course
    const quizList = (await db.query.quizzes.findMany({
      where: eq(quizzes.visible, true),
    })).filter((q) => q.activityId && activityIds.has(q.activityId));

    for (const q of quizList) {
      const attempts = await db.query.quizAttempts.findMany({
        where: and(
          eq(quizAttempts.quizId, q.id),
          eq(quizAttempts.userId, userId),
          eq(quizAttempts.status, "submitted")
        ),
      });

      attempts.forEach((att) => {
        if (att.score !== null && att.pointsEarned !== null && att.maxScore !== null) {
          gradeEntries.push({
            score: Number(att.pointsEarned),
            maxScore: Number(att.maxScore),
            weight: 40.0,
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

    // Find assignment submissions for this course
    const assignmentList = (await db.query.assignments.findMany()).filter((a) => activityIds.has(a.activityId));

    for (const a of assignmentList) {
      const act = await db.query.activities.findFirst({
        where: eq(activities.id, a.activityId),
      });

      const subs = await db.query.submissions.findMany({
        where: and(
          eq(submissions.assignmentId, a.id),
          eq(submissions.userId, userId),
          eq(submissions.status, "graded")
        ),
      });

      subs.forEach((sub) => {
        if (sub.grade !== null && a.maxGrade !== null) {
          gradeEntries.push({
            score: Number(sub.grade),
            maxScore: Number(a.maxGrade),
            weight: 60.0,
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
