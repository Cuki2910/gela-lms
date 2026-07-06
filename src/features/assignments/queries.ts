import { db } from "@/server/db";
import { activities } from "@/server/db/schema/lessons";
import { assignments, submissions, submissionFiles } from "@/server/db/schema/assignments";
import { courseSections } from "@/server/db/schema/courses";
import { eq, and } from "drizzle-orm";

export async function getAssignmentDetails(assignmentId: string) {
  // Try by assignment ID first, then by activityId (course page links use activity IDs)
  let assignment = await db.query.assignments.findFirst({
    where: eq(assignments.id, assignmentId),
  });
  if (!assignment) {
    assignment = await db.query.assignments.findFirst({
      where: eq(assignments.activityId, assignmentId),
    });
  }
  if (!assignment) return null;

  const activity = await db.query.activities.findFirst({
    where: eq(activities.id, assignment.activityId),
  });

  const section = activity
    ? await db.query.courseSections.findFirst({
      where: eq(courseSections.id, activity.sectionId),
    })
    : null;

  return {
    ...assignment,
    activity,
    courseId: section?.courseId ?? null,
  };
}

export async function getStudentSubmission(assignmentId: string, userId: string) {
  const submission = await db.query.submissions.findFirst({
    where: and(
      eq(submissions.assignmentId, assignmentId),
      eq(submissions.userId, userId)
    ),
  });

  if (!submission) return null;

  const subFiles = await db.query.submissionFiles.findMany({
    where: eq(submissionFiles.submissionId, submission.id),
  });

  const fileIds = subFiles.map(sf => sf.fileId);
  const attachedFiles = fileIds.length > 0 ? await db.query.files.findMany({
    where: (filesTable, { inArray }) => inArray(filesTable.id, fileIds),
  }) : [];

  return {
    ...submission,
    files: attachedFiles,
  };
}
