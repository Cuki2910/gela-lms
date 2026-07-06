"use server";

import { db } from "@/server/db";
import { submissions, submissionFiles, assignments } from "@/server/db/schema/assignments";
import { files } from "@/server/db/schema/files";
import { activityCompletion } from "@/server/db/schema/lessons";
import { eq, and } from "drizzle-orm";

import { requireUser } from "@/server/auth/session";
import { getCourseIdForActivity, requireCourseAccess } from "@/features/courses/access";
import { invalidateUserLearningCache } from "@/features/learning-cache";
import { allowsFileType, MAX_MOCK_FILES } from "./file-validation";

export async function submitAssignment(
  assignmentId: string,
  textResponse: string,
  attachedFiles: Array<{ name: string; size: number; type: string }>
) {
  try {
    const user = await requireUser();

    // 1. Verify assignment exists
    let assignment = await db.query.assignments.findFirst({
      where: eq(assignments.id, assignmentId),
    });
    if (!assignment) {
      assignment = await db.query.assignments.findFirst({
        where: eq(assignments.activityId, assignmentId),
      });
    }
    if (!assignment) {
      return { success: false, error: "Assignment not found" };
    }
    const courseId = await getCourseIdForActivity(assignment.activityId);
    if (!courseId) return { success: false, error: "Assignment not found" };
    await requireCourseAccess(user.id, courseId);

    if (attachedFiles.length > MAX_MOCK_FILES) {
      return { success: false, error: "Too many files" };
    }
    const maxFileSize = assignment.maxFileSize ?? 10485760;
    if (attachedFiles.some((fileItem) => fileItem.size > maxFileSize || !allowsFileType(assignment.allowedFileTypes, fileItem))) {
      return { success: false, error: "Invalid file" };
    }

    // 2. Check if already submitted
    const existingSubmission = await db.query.submissions.findFirst({
      where: and(
        eq(submissions.assignmentId, assignment.id),
        eq(submissions.userId, user.id)
      ),
    });

    if (existingSubmission && !assignment.allowResubmit) {
      return { success: false, error: "Bài tập này không cho phép nộp lại!" };
    }

    const submissionId = existingSubmission?.id || `sub-${Date.now()}`;

    // 3. Create or Update submission row
    if (existingSubmission) {
      await db
        .update(submissions)
        .set({
          textResponse,
          status: "submitted",
          submittedAt: new Date(),
        })
        .where(eq(submissions.id, submissionId));
        
      // Clean up previous files links
      await db.delete(submissionFiles).where(eq(submissionFiles.submissionId, submissionId));
    } else {
      await db.insert(submissions).values({
        id: submissionId,
        assignmentId: assignment.id,
        userId: user.id,
        textResponse,
        status: "submitted",
        submittedAt: new Date(),
      });
    }

    const existingCompletion = await db.query.activityCompletion.findFirst({
      where: and(
        eq(activityCompletion.activityId, assignment.activityId),
        eq(activityCompletion.userId, user.id)
      ),
    });
    if (!existingCompletion) {
      await db.insert(activityCompletion).values({
        id: `comp-${Date.now()}`,
        userId: user.id,
        activityId: assignment.activityId,
        status: "complete",
        completedAt: new Date(),
      });
    }

    // ponytail: metadata-only mock upload; replace this path with S3/R2 storage when real uploads land.
    for (const fileItem of attachedFiles) {
      const fileId = `file-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const storageKey = `uploads/${fileId}-${fileItem.name}`;
      
      // Write mock file info
      await db.insert(files).values({
        id: fileId,
        uploadedBy: user.id,
        originalName: fileItem.name,
        storageKey,
        fileSize: fileItem.size,
        mimeType: fileItem.type,
      });

      // Link file to submission
      const linkId = `sf-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      await db.insert(submissionFiles).values({
        id: linkId,
        submissionId,
        fileId,
      });
    }

    invalidateUserLearningCache(user.id, ["courses"], ["courses"]);
    return { success: true };
  } catch (error) {
    console.error("Error in submitAssignment:", error);
    return { success: false, error: "Lỗi hệ thống khi nộp bài tập" };
  }
}
