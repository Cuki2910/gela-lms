"use server";

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from "@/server/db";
import { submissions, submissionFiles, assignments } from "@/server/db/schema/assignments";
import { files } from "@/server/db/schema/files";
import { activityCompletion, activities, lessonFlashcards } from "@/server/db/schema/lessons";
import { courseSections } from "@/server/db/schema/courses";
import { eq, and, inArray, or } from "drizzle-orm";
import { z } from "zod";

import { requireUser } from "@/server/auth/session";
import { getCourseIdForActivity, requireActivityAccess, requireCourseRole } from "@/features/courses/access";
import { logAudit } from "@/server/audit/log";
import { invalidateUserLearningCache } from "@/features/learning-cache";
import { allowsFileType, allowsSubmissionContent, MAX_MOCK_FILES } from "./file-validation";
import { generateId } from '@/lib/crypto';
import { deletePrivateFile, savePrivateFile } from '@/server/storage/local';
import { parseDateTimeLocal } from '@/lib/date-time';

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
    revalidatePath(`/assignments/${assignment.id}`);
    return { success: true, receiptId: submissionId };
  } catch (error) {
    console.error("Error in submitAssignment:", error);
    return { success: false, error: "Lỗi hệ thống khi nộp bài tập" };
  }
}

export async function submitAssignmentFormAction(
  assignmentId: string,
  _previousState: { success: boolean; receiptId?: string; error?: string } | null,
  formData: FormData
) {
  return submitAssignment(assignmentId, formData);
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
    revalidatePath(`/assignments/${assignment.id}`);
    return { success: true };
  } catch {
    return { success: false, error: 'Could not save draft' };
  }
}

const assignmentEditorSchema = z.object({
  assignmentId: z.string().trim().min(1).max(64),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(5000),
  dueDate: z.string().trim().max(32),
  maxGrade: z.coerce.number().min(0).max(1000),
  intent: z.enum(['draft', 'publish']),
});

export async function saveAssignmentEditorAction(formData: FormData) {
  const parsed = assignmentEditorSchema.safeParse({
    assignmentId: formData.get('assignmentId'),
    title: formData.get('title'),
    description: formData.get('description'),
    dueDate: formData.get('dueDate'),
    maxGrade: formData.get('maxGrade'),
    intent: formData.get('intent'),
  });
  const fallbackPath = `/assignments/${String(formData.get('assignmentId') ?? '')}`;
  if (!parsed.success) redirect(fallbackPath);

  const actor = await requireUser();
  const assignment = await db
    .select({ id: assignments.id, activityId: assignments.activityId, courseId: courseSections.courseId })
    .from(assignments)
    .innerJoin(activities, eq(activities.id, assignments.activityId))
    .innerJoin(courseSections, eq(courseSections.id, activities.sectionId))
    .where(eq(assignments.id, parsed.data.assignmentId))
    .get();
  if (!assignment) redirect('/courses');
  await requireCourseRole(actor.id, assignment.courseId, ['teacher']);

  const dueDate = parsed.data.dueDate ? parseDateTimeLocal(parsed.data.dueDate, actor.timezone) : null;
  if (parsed.data.dueDate && !dueDate) redirect(fallbackPath);

  const visible = parsed.data.intent === 'publish';
  await db.transaction(async (transaction) => {
    await transaction.update(activities).set({ title: parsed.data.title, description: parsed.data.description, visible }).where(eq(activities.id, assignment.activityId));
    await transaction.update(assignments).set({ dueDate, maxGrade: parsed.data.maxGrade }).where(eq(assignments.id, assignment.id));
  });
  await logAudit(actor.id, 'assignment.updated', 'assignment', assignment.id, { courseId: assignment.courseId, visible, intent: parsed.data.intent });
  invalidateUserLearningCache(actor.id, ['courses', 'calendar'], ['courses']);
  redirect(`/assignments/${assignment.id}`);
}

const deleteAssignmentSchema = z.object({ assignmentId: z.string().trim().min(1).max(64) });

export async function deleteAssignmentAction(input: unknown) {
  const parsed = deleteAssignmentSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "invalid" };

  const user = await requireUser();
  const assignment = await db
    .select({ id: assignments.id, activityId: activities.id, courseId: courseSections.courseId, type: activities.type })
    .from(activities)
    .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
    .leftJoin(assignments, eq(assignments.activityId, activities.id))
    .where(or(eq(assignments.id, parsed.data.assignmentId), eq(activities.id, parsed.data.assignmentId)))
    .get();
  if (!assignment || assignment.type !== "assignment") return { success: false as const, error: "not_found" };

  await requireCourseRole(user.id, assignment.courseId, ["teacher"]);
  const [attachedFiles, materialFile] = await Promise.all([
    db
    .select({ id: files.id, storageKey: files.storageKey })
    .from(files)
    .innerJoin(submissionFiles, eq(submissionFiles.fileId, files.id))
    .innerJoin(submissions, eq(submissions.id, submissionFiles.submissionId))
    .where(eq(submissions.assignmentId, assignment.id ?? ""))
    .all(),
    assignment.id
      ? db.select({ id: files.id, storageKey: files.storageKey })
        .from(files)
        .innerJoin(assignments, eq(assignments.materialFileId, files.id))
        .where(eq(assignments.id, assignment.id))
        .get()
      : Promise.resolve(undefined),
  ]);
  const candidateFiles = [...new Map([...attachedFiles, ...(materialFile ? [materialFile] : [])].map((file) => [file.id, file])).values()];

  const orphanedStorageKeys = await db.transaction(async (transaction) => {
    await transaction.delete(activities).where(eq(activities.id, assignment.activityId));
    const candidateIds = candidateFiles.map((file) => file.id);
    const [remainingSubmissionRefs, remainingFlashcardRefs, remainingMaterialRefs] = candidateIds.length
      ? await Promise.all([
        transaction.select({ fileId: submissionFiles.fileId }).from(submissionFiles).where(inArray(submissionFiles.fileId, candidateIds)).all(),
        transaction.select({ fileId: lessonFlashcards.imageFileId }).from(lessonFlashcards).where(inArray(lessonFlashcards.imageFileId, candidateIds)).all(),
        transaction.select({ fileId: assignments.materialFileId }).from(assignments).where(inArray(assignments.materialFileId, candidateIds)).all(),
      ])
      : [[], [], []];
    const referencedIds = new Set([...remainingSubmissionRefs, ...remainingFlashcardRefs, ...remainingMaterialRefs].map((reference) => reference.fileId).filter(Boolean));
    const orphanedFiles = candidateFiles.filter((file) => !referencedIds.has(file.id));
    if (orphanedFiles.length) await transaction.delete(files).where(inArray(files.id, orphanedFiles.map((file) => file.id)));
    return orphanedFiles.map((file) => file.storageKey);
  });

  await Promise.allSettled(orphanedStorageKeys.map((storageKey) => deletePrivateFile(storageKey)));
  await logAudit(user.id, "assignment.deleted", "assignment", assignment.id ?? assignment.activityId, { activityId: assignment.activityId, courseId: assignment.courseId });
  invalidateUserLearningCache(user.id, ["courses", "grades"], ["courses", "grades"]);
  return { success: true as const, courseId: assignment.courseId };
}

const gradeSubmissionSchema = z.object({
  submissionId: z.string().trim().min(1).max(64),
  assignmentId: z.string().trim().min(1).max(64),
  grade: z.coerce.number().finite().min(0),
  feedback: z.string().trim().max(5000).optional().default(''),
});

export async function gradeSubmissionAction(formData: FormData) {
  const parsed = gradeSubmissionSchema.safeParse({
    submissionId: formData.get('submissionId'),
    assignmentId: formData.get('assignmentId'),
    grade: formData.get('grade'),
    feedback: formData.get('feedback'),
  });
  if (!parsed.success) redirect(`/assignments/${String(formData.get('assignmentId') ?? '')}`);

  const actor = await requireUser();
  const submission = await db.query.submissions.findFirst({
    where: eq(submissions.id, parsed.data.submissionId),
  });
  if (!submission || submission.assignmentId !== parsed.data.assignmentId || submission.status === 'draft') {
    redirect(`/assignments/${parsed.data.assignmentId}`);
  }

  const assignment = await db.query.assignments.findFirst({
    where: eq(assignments.id, parsed.data.assignmentId),
  });
  if (!assignment) redirect('/courses');

  const courseId = await getCourseIdForActivity(assignment.activityId);
  if (!courseId) redirect('/courses');
  await requireCourseRole(actor.id, courseId, ['teacher'], 'grade.write');

  if (parsed.data.grade > (assignment.maxGrade ?? 100)) redirect(`/assignments/${parsed.data.assignmentId}`);

  await db.update(submissions).set({
    status: 'graded',
    grade: parsed.data.grade,
    feedback: parsed.data.feedback || null,
    gradedBy: actor.id,
    gradedAt: new Date(),
  }).where(eq(submissions.id, submission.id));

  await logAudit(actor.id, 'assignment.graded', 'submission', submission.id, {
    assignmentId: parsed.data.assignmentId,
    grade: parsed.data.grade,
  });
  invalidateUserLearningCache(submission.userId, ['grades', 'courses'], ['courses']);
  revalidatePath(`/assignments/${parsed.data.assignmentId}`);
  redirect(`/assignments/${parsed.data.assignmentId}`);
}
