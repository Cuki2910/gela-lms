"use server";

import { db } from "@/server/db";
import { submissions, submissionFiles, assignments } from "@/server/db/schema/assignments";
import { files } from "@/server/db/schema/files";
import { activityCompletion } from "@/server/db/schema/lessons";
import { eq, and } from "drizzle-orm";

import { requireUser } from "@/server/auth/session";
import { requireActivityAccess } from "@/features/courses/access";
import { invalidateUserLearningCache } from "@/features/learning-cache";
import { allowsFileType, allowsSubmissionContent, MAX_MOCK_FILES } from "./file-validation";
import { generateId } from '@/lib/crypto';
import { savePrivateFile } from '@/server/storage/local';

export async function submitAssignment(
  assignmentId: string,
  formData: FormData
) {
  try {
    const user = await requireUser();
    const textResponse = String(formData.get('textResponse') ?? '').trim();
    const attachedFiles = formData.getAll('files').filter((value): value is File => value instanceof File && value.size > 0);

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
    await requireActivityAccess(user.id, assignment.activityId);

    if (!allowsSubmissionContent(assignment.submissionType, textResponse, attachedFiles.length)) {
      return { success: false, error: 'Submission does not match assignment requirements' };
    }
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

    if (existingSubmission && existingSubmission.status !== 'draft' && !assignment.allowResubmit) {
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

    for (const fileItem of attachedFiles) {
      const fileId = generateId();
      const extension = fileItem.name.includes('.') ? `.${fileItem.name.split('.').pop()!.toLowerCase()}` : '';
      const storageKey = `${fileId}${extension}`;
      await savePrivateFile(storageKey, fileItem);
      await db.insert(files).values({
        id: fileId,
        uploadedBy: user.id,
        originalName: fileItem.name,
        storageKey,
        fileSize: fileItem.size,
        mimeType: fileItem.type,
      });

      // Link file to submission
      await db.insert(submissionFiles).values({
        id: generateId(),
        submissionId,
        fileId,
      });
    }

    invalidateUserLearningCache(user.id, ["courses"], ["courses"]);
    return { success: true, receiptId: submissionId };
  } catch (error) {
    console.error("Error in submitAssignment:", error);
    return { success: false, error: "Lỗi hệ thống khi nộp bài tập" };
  }
}


export async function saveAssignmentDraft(assignmentId: string, formData: FormData) {
  try {
    const user = await requireUser();
    const textResponse = String(formData.get('textResponse') ?? '').trim();
    let assignment = await db.query.assignments.findFirst({ where: eq(assignments.id, assignmentId) });
    if (!assignment) assignment = await db.query.assignments.findFirst({ where: eq(assignments.activityId, assignmentId) });
    if (!assignment) return { success: false, error: 'Assignment not found' };
    await requireActivityAccess(user.id, assignment.activityId);
    const existing = await db.query.submissions.findFirst({ where: and(eq(submissions.assignmentId, assignment.id), eq(submissions.userId, user.id)) });
    if (existing && existing.status !== 'draft' && !assignment.allowResubmit) return { success: false, error: 'Assignment cannot be changed after submission' };
    if (existing) await db.update(submissions).set({ textResponse, status: 'draft' }).where(eq(submissions.id, existing.id));
    else await db.insert(submissions).values({ id: generateId(), assignmentId: assignment.id, userId: user.id, textResponse, status: 'draft', submittedAt: null });
    return { success: true };
  } catch {
    return { success: false, error: 'Could not save draft' };
  }
}
