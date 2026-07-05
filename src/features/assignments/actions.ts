"use server";

import { db } from "@/server/db";
import { submissions, submissionFiles, assignments } from "@/server/db/schema/assignments";
import { files } from "@/server/db/schema/files";
import { eq, and } from "drizzle-orm";

import { requireUser } from "@/server/auth/session";

export async function submitAssignment(
  assignmentId: string,
  textResponse: string,
  attachedFiles: Array<{ name: string; size: number; type: string }>
) {
  try {
    const user = await requireUser();

    // 1. Verify assignment exists
    const assignment = await db.query.assignments.findFirst({
      where: eq(assignments.id, assignmentId),
    });
    if (!assignment) {
      return { success: false, error: "Assignment not found" };
    }

    // 2. Check if already submitted
    const existingSubmission = await db.query.submissions.findFirst({
      where: and(
        eq(submissions.assignmentId, assignmentId),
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
        assignmentId,
        userId: user.id,
        textResponse,
        status: "submitted",
        submittedAt: new Date(),
      });
    }

    // 4. Register mock files in files table and link to submission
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

    return { success: true };
  } catch (error) {
    console.error("Error in submitAssignment:", error);
    return { success: false, error: "Lỗi hệ thống khi nộp bài tập" };
  }
}
