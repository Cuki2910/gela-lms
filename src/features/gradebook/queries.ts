import { unstable_cache } from "next/cache";
import { and, eq } from "drizzle-orm";

import { GRADES_TAG, userGradesTag } from "@/features/learning-cache";
import { db } from "@/server/db";
import { assignments, submissions } from "@/server/db/schema/assignments";
import { courseSections, courses, enrollments } from "@/server/db/schema/courses";
import { activities } from "@/server/db/schema/lessons";
import { quizAttempts, quizzes } from "@/server/db/schema/quizzes";
import { calculateCourseGrade, GradeEntry } from "./calculator";
import { activeEnrollmentCondition } from '@/features/courses/enrollment-access';

type GradeItem = {
  id: string;
  name: string;
  type: string;
  score: number;
  maxScore: number;
  percentage: number;
  feedback: string;
};

type MutableSummary = {
  courseTitle: string;
  gradeEntries: GradeEntry[];
  items: GradeItem[];
};

async function getStudentGradesSummaryUncached(userId: string) {
  const [quizRows, submissionRows] = await Promise.all([
    db
      .select({
        courseId: courses.id,
        courseTitle: courses.title,
        id: quizAttempts.id,
        name: quizzes.title,
        score: quizAttempts.pointsEarned,
        maxScore: quizAttempts.maxScore,
        percentage: quizAttempts.score,
      })
      .from(quizAttempts)
      .innerJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
      .innerJoin(activities, eq(quizzes.activityId, activities.id))
      .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
      .innerJoin(courses, eq(courseSections.courseId, courses.id))
      .innerJoin(
        enrollments,
        and(
          eq(enrollments.courseId, courses.id),
          eq(enrollments.userId, userId),
          activeEnrollmentCondition()
        )
      )
      .where(and(eq(quizAttempts.userId, userId), eq(quizAttempts.status, "submitted"), eq(quizzes.visible, true), eq(activities.gradesReleased, true)))
      .all(),
    db
      .select({
        courseId: courses.id,
        courseTitle: courses.title,
        id: submissions.id,
        name: activities.title,
        score: submissions.grade,
        maxScore: assignments.maxGrade,
        feedback: submissions.feedback,
      })
      .from(submissions)
      .innerJoin(assignments, eq(submissions.assignmentId, assignments.id))
      .innerJoin(activities, eq(assignments.activityId, activities.id))
      .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
      .innerJoin(courses, eq(courseSections.courseId, courses.id))
      .innerJoin(
        enrollments,
        and(
          eq(enrollments.courseId, courses.id),
          eq(enrollments.userId, userId),
          activeEnrollmentCondition()
        )
      )
      .where(and(eq(submissions.userId, userId), eq(submissions.status, "graded"), eq(activities.gradesReleased, true)))
      .all(),
  ]);

  const summaries = new Map<string, MutableSummary>();

  function summaryFor(courseId: string, courseTitle: string) {
    const existing = summaries.get(courseId);
    if (existing) return existing;

    const summary: MutableSummary = { courseTitle, gradeEntries: [], items: [] };
    summaries.set(courseId, summary);
    return summary;
  }

  for (const row of quizRows) {
    if (row.score === null || row.maxScore === null || row.percentage === null) continue;

    const score = Number(row.score);
    const maxScore = Number(row.maxScore);
    const summary = summaryFor(row.courseId, row.courseTitle);
    summary.gradeEntries.push({ score, maxScore, weight: 40.0 });
    summary.items.push({
      id: row.id,
      name: row.name,
      type: "Trac nghiem",
      score,
      maxScore,
      percentage: Number(row.percentage),
      feedback: "He thong tu dong cham diem.",
    });
  }

  for (const row of submissionRows) {
    if (row.score === null || row.maxScore === null) continue;

    const score = Number(row.score);
    const maxScore = Number(row.maxScore);
    const summary = summaryFor(row.courseId, row.courseTitle);
    summary.gradeEntries.push({ score, maxScore, weight: 60.0 });
    summary.items.push({
      id: row.id,
      name: row.name,
      type: "Tu luan",
      score,
      maxScore,
      percentage: maxScore > 0 ? (score / maxScore) * 100 : 0,
      feedback: row.feedback || "Tuyet voi!",
    });
  }

  return [...summaries.entries()].flatMap(([courseId, summary]) => {
    if (summary.gradeEntries.length === 0) return [];

    return [{
      courseId,
      courseTitle: summary.courseTitle,
      ...calculateCourseGrade(summary.gradeEntries),
      items: summary.items,
    }];
  });
}

export async function getStudentGradesSummary(userId: string) {
  return unstable_cache(
    () => getStudentGradesSummaryUncached(userId),
    [userId],
    { tags: [userGradesTag(userId), GRADES_TAG], revalidate: 60 }
  )();
}
