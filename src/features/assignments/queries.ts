import { and, asc, count, eq, inArray, or } from 'drizzle-orm';

import type {
  AssignmentManagerCourse,
  AssignmentManagerItem,
} from './manager-model';
import { activeEnrollmentCondition } from '@/features/courses/enrollment-access';
import { db } from '@/server/db';
import { assignments, submissionFiles, submissions } from '@/server/db/schema/assignments';
import {
  courseGroups,
  courses,
  courseSections,
  enrollments,
} from '@/server/db/schema/courses';
import { activities, lessons } from '@/server/db/schema/lessons';
import { files } from '@/server/db/schema/files';
import { users } from '@/server/db/schema/users';

export async function getAssignmentManagerData(userId: string) {
  const courseRows = await db
    .select({ id: courses.id, title: courses.title })
    .from(enrollments)
    .innerJoin(courses, eq(courses.id, enrollments.courseId))
    .where(and(
      eq(enrollments.userId, userId),
      eq(enrollments.role, 'teacher'),
      activeEnrollmentCondition(),
    ))
    .all();

  const courseIds = courseRows.map((course) => course.id);
  if (!courseIds.length) {
    return { courses: [] as AssignmentManagerCourse[], items: [] as AssignmentManagerItem[] };
  }

  const [sections, groups] = await Promise.all([
    db
      .select({
        id: courseSections.id,
        courseId: courseSections.courseId,
        title: courseSections.title,
      })
      .from(courseSections)
      .where(inArray(courseSections.courseId, courseIds))
      .orderBy(courseSections.sortOrder)
      .all(),
    db
      .select({
        id: courseGroups.id,
        courseId: courseGroups.courseId,
        name: courseGroups.name,
      })
      .from(courseGroups)
      .where(inArray(courseGroups.courseId, courseIds))
      .orderBy(courseGroups.name)
      .all(),
  ]);

  const sectionIds = sections.map((section) => section.id);
  if (!sectionIds.length) {
    return {
      courses: courseRows.map((course) => ({
        ...course,
        sections: [],
        groups: groups
          .filter((group) => group.courseId === course.id)
          .map(({ id, name }) => ({ id, name })),
      })),
      items: [] as AssignmentManagerItem[],
    };
  }

  const rows = await db
    .select({
      activityId: activities.id,
      type: activities.type,
      title: activities.title,
      description: activities.description,
      visible: activities.visible,
      sectionId: activities.sectionId,
      assignmentId: assignments.id,
      dueDate: assignments.dueDate,
      maxGrade: assignments.maxGrade,
      lessonId: lessons.id,
      lessonKind: lessons.kind,
    })
    .from(activities)
    .leftJoin(assignments, eq(assignments.activityId, activities.id))
    .leftJoin(lessons, eq(lessons.activityId, activities.id))
    .where(and(
      inArray(activities.sectionId, sectionIds),
      inArray(activities.type, ['assignment', 'lesson']),
    ))
    .all();

  const assignmentIds = rows.flatMap((row) => (
    row.assignmentId ? [row.assignmentId] : []
  ));
  const submittedRows = assignmentIds.length
    ? await db
      .select({ assignmentId: submissions.assignmentId, value: count() })
      .from(submissions)
      .where(and(
        inArray(submissions.assignmentId, assignmentIds),
        eq(submissions.status, 'submitted'),
      ))
      .groupBy(submissions.assignmentId)
      .all()
    : [];

  const submittedByAssignment = new Map(
    submittedRows.map((row) => [row.assignmentId, row.value]),
  );
  const sectionById = new Map(sections.map((section) => [section.id, section]));
  const courseById = new Map(courseRows.map((course) => [course.id, course]));

  const items: AssignmentManagerItem[] = rows.flatMap((row) => {
    const section = sectionById.get(row.sectionId);
    const course = section ? courseById.get(section.courseId) : null;
    const subtypeId = row.assignmentId ?? row.lessonId;

    if (!section || !course || !subtypeId) return [];

    return [{
      activityId: row.activityId,
      subtypeId,
      type: row.type as 'assignment' | 'lesson',
      title: row.title,
      description: row.description,
      visible: row.visible ?? true,
      courseId: course.id,
      courseTitle: course.title,
      sectionId: section.id,
      sectionTitle: section.title,
      dueDate: row.dueDate,
      maxGrade: row.maxGrade,
      lessonKind: row.lessonKind,
      submittedCount: row.assignmentId
        ? submittedByAssignment.get(row.assignmentId) ?? 0
        : 0,
    }];
  });

  return {
    courses: courseRows.map((course) => ({
      ...course,
      sections: sections
        .filter((section) => section.courseId === course.id)
        .map(({ id, title }) => ({ id, title })),
      groups: groups
        .filter((group) => group.courseId === course.id)
        .map(({ id, name }) => ({ id, name })),
    })),
    items,
  };
}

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

  const [activity, materialFile] = await Promise.all([
    db.query.activities.findFirst({
      where: eq(activities.id, assignment.activityId),
    }),
    assignment.materialFileId
      ? db.query.files.findFirst({ where: eq(files.id, assignment.materialFileId) })
      : Promise.resolve(null),
  ]);

  const section = activity
    ? await db.query.courseSections.findFirst({
      where: eq(courseSections.id, activity.sectionId),
    })
    : null;

  return {
    ...assignment,
    activity,
    courseId: section?.courseId ?? null,
    materialFile: materialFile
      ? { id: materialFile.id, originalName: materialFile.originalName }
      : null,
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

export async function getAssignmentSubmissionsForGrading(assignmentId: string) {
  const rows = await db
    .select({
      submissionId: submissions.id,
      userId: submissions.userId,
      studentName: users.name,
      studentEmail: users.email,
      textResponse: submissions.textResponse,
      status: submissions.status,
      submittedAt: submissions.submittedAt,
      grade: submissions.grade,
      feedback: submissions.feedback,
    })
    .from(submissions)
    .innerJoin(users, eq(submissions.userId, users.id))
    .where(and(
      eq(submissions.assignmentId, assignmentId),
      or(eq(submissions.status, 'submitted'), eq(submissions.status, 'graded')),
    ))
    .orderBy(asc(submissions.submittedAt))
    .all();

  const submissionIds = rows.map((row) => row.submissionId);
  const fileLinks = submissionIds.length
    ? await db
      .select({ submissionId: submissionFiles.submissionId, id: files.id, originalName: files.originalName, fileSize: files.fileSize })
      .from(submissionFiles)
      .innerJoin(files, eq(submissionFiles.fileId, files.id))
      .where(inArray(submissionFiles.submissionId, submissionIds))
      .all()
    : [];

  const filesBySubmission = new Map<string, typeof fileLinks>();
  for (const file of fileLinks) {
    const list = filesBySubmission.get(file.submissionId) ?? [];
    list.push(file);
    filesBySubmission.set(file.submissionId, list);
  }

  return rows.map((row) => ({
    ...row,
    files: (filesBySubmission.get(row.submissionId) ?? []).map(({ id, originalName, fileSize }) => ({ id, originalName, fileSize })),
  }));
}
