import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { requireActivityAccess } from '@/features/courses/access';
import { activeEnrollmentCondition } from '@/features/courses/enrollment-access';
import { hasCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import {
  assignments,
  submissionFiles,
  submissions,
} from '@/server/db/schema/assignments';
import { courseSections, enrollments } from '@/server/db/schema/courses';
import { files } from '@/server/db/schema/files';
import {
  activities,
  lessonFlashcards,
  lessons,
} from '@/server/db/schema/lessons';
import { parentStudentLinks } from '@/server/db/schema/parent_child';
import { readPrivateFile } from '@/server/storage/local';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ fileId: string }> },
) {
  const user = await requireUser();
  const { fileId } = await params;

  const submissionFile = await db
    .select({
      storageKey: files.storageKey,
      originalName: files.originalName,
      mimeType: files.mimeType,
      submissionUserId: submissions.userId,
      courseId: courseSections.courseId,
    })
    .from(files)
    .innerJoin(submissionFiles, eq(submissionFiles.fileId, files.id))
    .innerJoin(submissions, eq(submissions.id, submissionFiles.submissionId))
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .innerJoin(activities, eq(activities.id, assignments.activityId))
    .innerJoin(courseSections, eq(courseSections.id, activities.sectionId))
    .where(eq(files.id, fileId))
    .get();

  if (submissionFile) {
    await authorizeSubmissionFile(user.id, submissionFile);
    return servePrivateFile(submissionFile, 'attachment', 'download');
  }

  const assignmentMaterialFile = await db
    .select({
      storageKey: files.storageKey,
      originalName: files.originalName,
      mimeType: files.mimeType,
      activityId: activities.id,
      activityVisible: activities.visible,
      courseId: courseSections.courseId,
    })
    .from(files)
    .innerJoin(assignments, eq(assignments.materialFileId, files.id))
    .innerJoin(activities, eq(activities.id, assignments.activityId))
    .innerJoin(courseSections, eq(courseSections.id, activities.sectionId))
    .where(eq(files.id, fileId))
    .get();

  if (assignmentMaterialFile) {
    const [canReadAssignments, canReadCourse, enrollment] = await Promise.all([
      hasCapability('assignment.read', assignmentMaterialFile.courseId),
      hasCapability('course.read', assignmentMaterialFile.courseId),
      db.select({ role: enrollments.role }).from(enrollments).where(and(
        eq(enrollments.userId, user.id),
        eq(enrollments.courseId, assignmentMaterialFile.courseId),
        activeEnrollmentCondition(),
      )).get(),
    ]);
    const canReadDraft = canReadAssignments || canReadCourse || enrollment?.role === 'teacher';
    if (!canReadDraft) {
      if (assignmentMaterialFile.activityVisible === false) redirect('/');
      await requireActivityAccess(user.id, assignmentMaterialFile.activityId);
    }
    return servePrivateFile(assignmentMaterialFile, 'inline', 'assignment-video');
  }

  const flashcardImage = await db
    .select({
      storageKey: files.storageKey,
      originalName: files.originalName,
      mimeType: files.mimeType,
      activityId: activities.id,
      activityVisible: activities.visible,
      courseId: courseSections.courseId,
    })
    .from(files)
    .innerJoin(lessonFlashcards, eq(lessonFlashcards.imageFileId, files.id))
    .innerJoin(lessons, eq(lessons.id, lessonFlashcards.lessonId))
    .innerJoin(activities, eq(activities.id, lessons.activityId))
    .innerJoin(courseSections, eq(courseSections.id, activities.sectionId))
    .where(eq(files.id, fileId))
    .get();

  if (!flashcardImage) redirect('/');

  const [canReadAssignments, canReadCourse, enrollment] = await Promise.all([
    hasCapability('assignment.read', flashcardImage.courseId),
    hasCapability('course.read', flashcardImage.courseId),
    db
      .select({ role: enrollments.role })
      .from(enrollments)
      .where(and(
        eq(enrollments.userId, user.id),
        eq(enrollments.courseId, flashcardImage.courseId),
        activeEnrollmentCondition(),
      ))
      .get(),
  ]);

  const canReadDraft = canReadAssignments
    || canReadCourse
    || enrollment?.role === 'teacher';

  if (!canReadDraft) {
    if (flashcardImage.activityVisible === false) redirect('/');
    await requireActivityAccess(user.id, flashcardImage.activityId);
  }

  return servePrivateFile(flashcardImage, 'inline', 'image');
}

async function authorizeSubmissionFile(
  userId: string,
  file: {
    submissionUserId: string;
    courseId: string;
  },
) {
  const isPrivileged = await hasCapability('assignment.read', file.courseId);
  const enrollment = !isPrivileged && userId !== file.submissionUserId
    ? await db
      .select({ role: enrollments.role })
      .from(enrollments)
      .where(and(
        eq(enrollments.userId, userId),
        eq(enrollments.courseId, file.courseId),
        activeEnrollmentCondition(),
      ))
      .get()
    : null;
  const parentAccess = !isPrivileged
    && userId !== file.submissionUserId
    && !enrollment
    && await hasCapability('parent.read')
    ? await db
      .select({ id: parentStudentLinks.id })
      .from(parentStudentLinks)
      .where(and(
        eq(parentStudentLinks.parentId, userId),
        eq(parentStudentLinks.studentId, file.submissionUserId),
        eq(parentStudentLinks.approved, true),
        or(
          isNull(parentStudentLinks.expiresAt),
          gt(parentStudentLinks.expiresAt, new Date()),
        ),
      ))
      .get()
    : null;

  if (
    !isPrivileged
    && userId !== file.submissionUserId
    && enrollment?.role !== 'teacher'
    && !parentAccess
  ) {
    redirect('/');
  }
}

async function servePrivateFile(
  file: {
    storageKey: string;
    originalName: string;
    mimeType: string | null;
  },
  disposition: 'attachment' | 'inline',
  fallbackName: string,
) {
  try {
    const body = await readPrivateFile(file.storageKey);
    const filename = file.originalName
      .replace(/[^a-zA-Z0-9._() -]/g, '_')
      .replace(/[\r\n]/g, '');

    return new Response(body, {
      headers: {
        'Content-Disposition': `${disposition}; filename="${filename || fallbackName}"`,
        'Content-Type': file.mimeType || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    redirect('/');
  }
}
