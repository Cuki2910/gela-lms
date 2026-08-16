"use server";

import { and, desc, eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/server/db";
import { courseGroups, courses, courseSections, enrollments } from "@/server/db/schema/courses";
import { users } from '@/server/db/schema/users';
import { activities, lessonFlashcards, lessons } from "@/server/db/schema/lessons";
import { files } from '@/server/db/schema/files';
import { assignments, submissionFiles, submissions } from '@/server/db/schema/assignments';
import { questionOptions, questions, quizzes } from '@/server/db/schema/quizzes';
import { courseResources } from '@/server/db/schema/resources';
import { auditLog } from '@/server/db/schema/audit';
import { roleCapabilities, userRoleAssignments } from '@/server/db/schema/roles';
import { requireUser } from "@/server/auth/session";
import { requireCapability } from '@/server/auth/authorization';
import { logAudit } from '@/server/audit/log';
import { redirectWithActionError } from '@/server/audit/action-error';
import { generateId } from "@/lib/crypto";
import { parseDateTimeLocal } from '@/lib/date-time';
import { getCourseIdForSection, getVisibleCourse, requireCourseRole } from "./access";
import { invalidateUserLearningCache } from "@/features/learning-cache";
import { assignmentCreatorSchema } from '@/features/assignments/creator-schema';
import { lessonCreatorSchema } from '@/features/lessons/creator-schema';
import { detectFlashcardImage, MAX_FLASHCARD_IMAGE_BYTES } from '@/features/lessons/image-validation';
import { detectAssignmentMaterialVideo, getAssignmentMaterialVideoType, MAX_ASSIGNMENT_MATERIAL_VIDEO_BYTES } from '@/features/assignments/material-video';
import { deletePrivateFile, savePrivateFile } from '@/server/storage/local';
import { z } from 'zod';

export async function createCourseAction(formData: FormData) {
  const user = await requireUser();
  const title = String(formData.get("title") ?? "").trim();
  const code = String(formData.get('code') ?? '').trim().toUpperCase();
  const description = String(formData.get("description") ?? "").trim();
  const templateCourseId = String(formData.get('templateCourseId') ?? '').trim();
  const templateDateShiftDays = Number(formData.get('templateDateShiftDays') ?? 0);
  const startDate = parseDateTimeLocal(String(formData.get('startDate') ?? ''), user.timezone);
  const endDate = parseDateTimeLocal(String(formData.get('endDate') ?? ''), user.timezone);

  if (!title || !/^[A-Z0-9][A-Z0-9-]{2,31}$/.test(code) || !startDate || !endDate || endDate <= startDate || !Number.isInteger(templateDateShiftDays) || Math.abs(templateDateShiftDays) > 3650) return redirectWithActionError(user.id, '/courses/new', 'validation', 'course.create_failed');
  if (await db.select({ id: courses.id }).from(courses).where(eq(courses.code, code)).get()) return redirectWithActionError(user.id, '/courses/new', 'exists', 'course.create_failed');
  await requireCapability('course.create');

  const template = templateCourseId ? await db.select().from(courses).where(eq(courses.id, templateCourseId)).get() : null;
  if (templateCourseId && !template) return redirectWithActionError(user.id, '/courses/new', 'validation', 'course.create_failed');
  if (template) await requireCourseRole(user.id, template.id, ['teacher']);

  const sourceSections = template ? await db.select().from(courseSections).where(eq(courseSections.courseId, template.id)).orderBy(courseSections.sortOrder).all() : [];
  const sourceSectionIds = sourceSections.map((section) => section.id);
  const sourceActivities = sourceSectionIds.length ? await db.select().from(activities).where(inArray(activities.sectionId, sourceSectionIds)).orderBy(activities.sortOrder).all() : [];
  const sourceActivityIds = sourceActivities.map((activity) => activity.id);
  const [sourceGroups, sourceResources, sourceLessons, sourceAssignments, sourceQuizzes] = await Promise.all([
    template ? db.select().from(courseGroups).where(eq(courseGroups.courseId, template.id)).all() : [],
    sourceSectionIds.length ? db.select().from(courseResources).where(inArray(courseResources.sectionId, sourceSectionIds)).all() : [],
    sourceActivityIds.length ? db.select().from(lessons).where(inArray(lessons.activityId, sourceActivityIds)).all() : [],
    sourceActivityIds.length ? db.select().from(assignments).where(inArray(assignments.activityId, sourceActivityIds)).all() : [],
    sourceActivityIds.length ? db.select().from(quizzes).where(inArray(quizzes.activityId, sourceActivityIds)).all() : [],
  ]);
  const sourceLessonIds = sourceLessons.map((lesson) => lesson.id);
  const sourceFlashcards = sourceLessonIds.length
    ? await db.select().from(lessonFlashcards)
      .where(inArray(lessonFlashcards.lessonId, sourceLessonIds)).all()
    : [];
  const sourceQuizIds = sourceQuizzes.map((quiz) => quiz.id);
  const sourceQuestions = sourceQuizIds.length ? await db.select().from(questions).where(inArray(questions.quizId, sourceQuizIds)).all() : [];
  const sourceQuestionIds = sourceQuestions.map((question) => question.id);
  const sourceOptions = sourceQuestionIds.length ? await db.select().from(questionOptions).where(inArray(questionOptions.questionId, sourceQuestionIds)).all() : [];
  const shiftDate = (value: Date | null) => value ? new Date(value.getTime() + templateDateShiftDays * 86_400_000) : null;
  const id = generateId();
  await db.transaction(async (transaction) => {
    await transaction.insert(courses).values({
      id,
      title,
      code,
      description: description || template?.description || null,
      coverImageUrl: template?.coverImageUrl || null,
      groupMode: template?.groupMode ?? 'none',
      startDate,
      endDate,
      createdBy: user.id,
      status: 'draft',
      visible: false,
    });
    await transaction.insert(enrollments).values({ id: generateId(), userId: user.id, courseId: id, role: 'teacher', status: 'active' });

    const groupIdsBySource = new Map<string, string>();
    for (const group of sourceGroups) {
      const groupId = generateId();
      groupIdsBySource.set(group.id, groupId);
      await transaction.insert(courseGroups).values({ id: groupId, courseId: id, name: group.name });
    }

    const sectionIdsBySource = new Map<string, string>();
    for (const section of sourceSections) {
      const sectionId = generateId();
      sectionIdsBySource.set(section.id, sectionId);
      await transaction.insert(courseSections).values({ id: sectionId, courseId: id, title: section.title, summary: section.summary, sortOrder: section.sortOrder, visible: false });
    }
    for (const resource of sourceResources) {
      const sectionId = sectionIdsBySource.get(resource.sectionId);
      if (sectionId) await transaction.insert(courseResources).values({ id: generateId(), sectionId, type: resource.type, title: resource.title, content: resource.content, url: resource.url, sortOrder: resource.sortOrder });
    }

    const activityIdsBySource = new Map<string, string>();
    for (const activity of sourceActivities) {
      const sectionId = sectionIdsBySource.get(activity.sectionId);
      if (!sectionId) continue;
      const activityId = generateId();
      activityIdsBySource.set(activity.id, activityId);
      await transaction.insert(activities).values({ id: activityId, sectionId, groupId: activity.groupId ? groupIdsBySource.get(activity.groupId) ?? null : null, type: activity.type, title: activity.title, description: activity.description, sortOrder: activity.sortOrder, visible: false, availableFrom: shiftDate(activity.availableFrom), availableUntil: shiftDate(activity.availableUntil), prerequisiteActivityId: null, minimumScore: activity.minimumScore, profileField: activity.profileField, profileValue: activity.profileValue, completionMode: activity.completionMode, completionThreshold: activity.completionThreshold });
    }
    for (const activity of sourceActivities) {
      const activityId = activityIdsBySource.get(activity.id);
      if (!activityId) continue;
      const lesson = sourceLessons.find((item) => item.activityId === activity.id);
      const assignment = sourceAssignments.find((item) => item.activityId === activity.id);
      const quiz = sourceQuizzes.find((item) => item.activityId === activity.id);
      if (lesson) {
        const lessonId = generateId();
        await transaction.insert(lessons).values({ id: lessonId, activityId, kind: lesson.kind, contentHtml: lesson.contentHtml, videoUrl: lesson.videoUrl, videoDuration: lesson.videoDuration, estimatedTime: lesson.estimatedTime });
        for (const card of sourceFlashcards.filter((item) => item.lessonId === lesson.id)) {
          await transaction.insert(lessonFlashcards).values({ id: generateId(), lessonId, imageFileId: card.imageFileId, english: card.english, vietnamese: card.vietnamese, meaning: card.meaning, sortOrder: card.sortOrder });
        }
      }
      if (assignment) await transaction.insert(assignments).values({ id: generateId(), activityId, dueDate: shiftDate(assignment.dueDate), cutoffDate: shiftDate(assignment.cutoffDate), maxFileSize: assignment.maxFileSize, allowedFileTypes: assignment.allowedFileTypes, maxGrade: assignment.maxGrade, submissionType: assignment.submissionType, allowResubmit: assignment.allowResubmit, materialVideoUrl: assignment.materialVideoUrl });
      if (quiz) {
        const quizId = generateId();
        await transaction.insert(quizzes).values({ id: quizId, activityId, title: quiz.title, description: quiz.description, timeLimit: quiz.timeLimit, dueDate: shiftDate(quiz.dueDate), maxAttempts: quiz.maxAttempts, passingGrade: quiz.passingGrade, visible: false });
        for (const question of sourceQuestions.filter((item) => item.quizId === quiz.id)) {
          const questionId = generateId();
          await transaction.insert(questions).values({ id: questionId, quizId, type: question.type, text: question.text, points: question.points, sortOrder: question.sortOrder, explanation: question.explanation });
          for (const option of sourceOptions.filter((item) => item.questionId === question.id)) await transaction.insert(questionOptions).values({ id: generateId(), questionId, text: option.text, isCorrect: option.isCorrect, sortOrder: option.sortOrder });
        }
      }
      const prerequisiteActivityId = activity.prerequisiteActivityId ? activityIdsBySource.get(activity.prerequisiteActivityId) ?? null : null;
      if (prerequisiteActivityId) await transaction.update(activities).set({ prerequisiteActivityId }).where(eq(activities.id, activityId));
    }
  });

  await logAudit(user.id, 'course.created', 'course', id, { templateCourseId: template?.id ?? null, sections: sourceSections.length, activities: sourceActivities.length, dateShiftDays: templateDateShiftDays });
  invalidateUserLearningCache(user.id, ["courses", "calendar"], ["courses"]);
  redirect(`/courses/${id}`);
}

export async function addSectionAction(formData: FormData) {
  const user = await requireUser();
  const courseId = String(formData.get("courseId") ?? "");
  const title = String(formData.get("title") ?? "").trim();

  if (!courseId || !title) return;
  await requireCourseRole(user.id, courseId, ["teacher"]);

  // Get max sort order
  const last = await db
    .select({ sortOrder: courseSections.sortOrder })
    .from(courseSections)
    .where(eq(courseSections.courseId, courseId))
    .orderBy(courseSections.sortOrder)
    .all();
  const nextOrder = (last.length > 0 ? (last[last.length - 1]?.sortOrder ?? 0) + 1 : 0);

  await db.insert(courseSections).values({
    id: generateId(),
    courseId,
    title,
    sortOrder: nextOrder,
  });

  invalidateUserLearningCache(user.id, [], ["courses"]);
  redirect(`/courses/${courseId}`);
}

const deleteEmptySectionSchema = z.object({
  courseId: z.string().trim().min(1).max(64),
  sectionId: z.string().trim().min(1).max(64),
});

export async function deleteEmptySectionAction(input: unknown) {
  const parsed = deleteEmptySectionSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: 'invalid' };

  const actor = await requireUser();
  await requireCourseRole(actor.id, parsed.data.courseId, ['teacher']);
  const section = await db.select({ id: courseSections.id }).from(courseSections)
    .where(and(eq(courseSections.id, parsed.data.sectionId), eq(courseSections.courseId, parsed.data.courseId)))
    .get();
  if (!section) return { success: false as const, error: 'not_found' };

  const [activity, resource] = await Promise.all([
    db.select({ id: activities.id }).from(activities).where(eq(activities.sectionId, section.id)).get(),
    db.select({ id: courseResources.id }).from(courseResources).where(eq(courseResources.sectionId, section.id)).get(),
  ]);
  if (activity || resource) return { success: false as const, error: 'not_empty' };

  await db.delete(courseSections).where(eq(courseSections.id, section.id));
  await logAudit(actor.id, 'course.section_deleted', 'course_section', section.id, { courseId: parsed.data.courseId });
  invalidateUserLearningCache(actor.id, ['courses'], ['courses']);
  return { success: true as const };
}

export async function setSectionVisibilityAction(formData: FormData) {
  const actor = await requireUser();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const sectionId = String(formData.get('sectionId') ?? '').trim();
  const visible = formData.get('visible') === 'true';
  if (!courseId || !sectionId) redirect('/courses');
  await requireCourseRole(actor.id, courseId, ['teacher']);
  await db.update(courseSections).set({ visible }).where(and(eq(courseSections.id, sectionId), eq(courseSections.courseId, courseId)));
  await logAudit(actor.id, 'course.section_visibility_changed', 'course_section', sectionId, { visible });
  invalidateUserLearningCache(actor.id, ['courses'], ['courses']);
  redirect(`/courses/${courseId}`);
}

export async function moveSectionAction(formData: FormData) {
  const actor = await requireUser();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const sectionId = String(formData.get('sectionId') ?? '').trim();
  const direction = String(formData.get('direction') ?? '').trim();
  if (!courseId || !sectionId || !['up', 'down'].includes(direction)) redirect('/courses');
  await requireCourseRole(actor.id, courseId, ['teacher']);
  const sections = await db.select().from(courseSections).where(eq(courseSections.courseId, courseId)).orderBy(courseSections.sortOrder).all();
  const index = sections.findIndex((section) => section.id === sectionId);
  const target = sections[index + (direction === 'up' ? -1 : 1)];
  const current = sections[index];
  if (!current || !target) redirect(`/courses/${courseId}`);
  await db.transaction(async (transaction) => {
    await transaction.update(courseSections).set({ sortOrder: target.sortOrder }).where(eq(courseSections.id, current.id));
    await transaction.update(courseSections).set({ sortOrder: current.sortOrder }).where(eq(courseSections.id, target.id));
  });
  await logAudit(actor.id, 'course.section_reordered', 'course_section', sectionId, { direction });
  invalidateUserLearningCache(actor.id, ['courses'], ['courses']);
  redirect(`/courses/${courseId}`);
}

export async function copySectionAction(formData: FormData) {
  const actor = await requireUser();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const sectionId = String(formData.get('sectionId') ?? '').trim();
  const targetCourseId = String(formData.get('targetCourseId') ?? courseId).trim() || courseId;
  const dateShiftDays = Number(formData.get('dateShiftDays') ?? 0);
  if (!courseId || !sectionId || !Number.isInteger(dateShiftDays) || Math.abs(dateShiftDays) > 3650) redirect('/courses');
  await requireCourseRole(actor.id, courseId, ['teacher']);
  await requireCourseRole(actor.id, targetCourseId, ['teacher']);
  const section = await db.select().from(courseSections).where(and(eq(courseSections.id, sectionId), eq(courseSections.courseId, courseId))).get();
  if (!section) redirect(`/courses/${courseId}`);
  const [activitiesToCopy, last] = await Promise.all([
    db.select().from(activities).where(eq(activities.sectionId, section.id)).orderBy(activities.sortOrder).all(),
    db.select({ sortOrder: courseSections.sortOrder }).from(courseSections).where(eq(courseSections.courseId, targetCourseId)).orderBy(desc(courseSections.sortOrder)).get(),
  ]);
  const activityIds = activitiesToCopy.map((activity) => activity.id);
  const [resourcesToCopy, lessonsToCopy, assignmentsToCopy, quizzesToCopy] = await Promise.all([
    db.select().from(courseResources).where(eq(courseResources.sectionId, section.id)).all(),
    activityIds.length ? db.select().from(lessons).where(inArray(lessons.activityId, activityIds)).all() : [],
    activityIds.length ? db.select().from(assignments).where(inArray(assignments.activityId, activityIds)).all() : [],
    activityIds.length ? db.select().from(quizzes).where(inArray(quizzes.activityId, activityIds)).all() : [],
  ]);
  const quizIds = quizzesToCopy.map((quiz) => quiz.id);
  const lessonIdsToCopy = lessonsToCopy.map((lesson) => lesson.id);
  const flashcardsToCopy = lessonIdsToCopy.length
    ? await db.select().from(lessonFlashcards)
      .where(inArray(lessonFlashcards.lessonId, lessonIdsToCopy)).all()
    : [];
  const questionsToCopy = quizIds.length ? await db.select().from(questions).where(inArray(questions.quizId, quizIds)).all() : [];
  const questionIds = questionsToCopy.map((question) => question.id);
  const optionsToCopy = questionIds.length ? await db.select().from(questionOptions).where(inArray(questionOptions.questionId, questionIds)).all() : [];
  const [sourceGroups, targetGroups] = await Promise.all([
    db.select().from(courseGroups).where(eq(courseGroups.courseId, courseId)).all(),
    targetCourseId === courseId ? Promise.resolve([]) : db.select().from(courseGroups).where(eq(courseGroups.courseId, targetCourseId)).all(),
  ]);
  const shiftDate = (value: Date | null) => value ? new Date(value.getTime() + dateShiftDays * 86_400_000) : null;
  const copiedId = generateId();
  await db.transaction(async (transaction) => {
    await transaction.insert(courseSections).values({ id: copiedId, courseId: targetCourseId, title: targetCourseId === courseId ? `${section.title} (Copy)` : section.title, summary: section.summary, visible: false, sortOrder: (last?.sortOrder ?? 0) + 1 });
    for (const resource of resourcesToCopy) await transaction.insert(courseResources).values({ id: generateId(), sectionId: copiedId, type: resource.type, title: resource.title, content: resource.content, url: resource.url, sortOrder: resource.sortOrder });
    const groupIdsBySource = new Map<string, string>();
    if (targetCourseId === courseId) {
      for (const group of sourceGroups) groupIdsBySource.set(group.id, group.id);
    } else {
      const targetGroupsByName = new Map(targetGroups.map((group) => [group.name.trim().toLocaleLowerCase(), group.id]));
      for (const group of sourceGroups) {
        const groupId = targetGroupsByName.get(group.name.trim().toLocaleLowerCase()) ?? generateId();
        if (!targetGroupsByName.has(group.name.trim().toLocaleLowerCase())) {
          targetGroupsByName.set(group.name.trim().toLocaleLowerCase(), groupId);
          await transaction.insert(courseGroups).values({ id: groupId, courseId: targetCourseId, name: group.name });
        }
        groupIdsBySource.set(group.id, groupId);
      }
    }
    const activityIdsBySource = new Map<string, string>();
    for (const activity of activitiesToCopy) {
      const activityId = generateId();
      activityIdsBySource.set(activity.id, activityId);
      await transaction.insert(activities).values({ id: activityId, sectionId: copiedId, groupId: activity.groupId ? groupIdsBySource.get(activity.groupId) ?? null : null, type: activity.type, title: activity.title, description: activity.description, sortOrder: activity.sortOrder, visible: false, availableFrom: shiftDate(activity.availableFrom), availableUntil: shiftDate(activity.availableUntil), prerequisiteActivityId: null, minimumScore: activity.minimumScore, profileField: activity.profileField, profileValue: activity.profileValue, completionMode: activity.completionMode, completionThreshold: activity.completionThreshold });
    }
    for (const activity of activitiesToCopy) {
      const activityId = activityIdsBySource.get(activity.id)!;
      const lesson = lessonsToCopy.find((item) => item.activityId === activity.id);
      const assignment = assignmentsToCopy.find((item) => item.activityId === activity.id);
      const quiz = quizzesToCopy.find((item) => item.activityId === activity.id);
      if (lesson) {
        const lessonId = generateId();
        await transaction.insert(lessons).values({ id: lessonId, activityId, kind: lesson.kind, contentHtml: lesson.contentHtml, videoUrl: lesson.videoUrl, videoDuration: lesson.videoDuration, estimatedTime: lesson.estimatedTime });
        for (const card of flashcardsToCopy.filter((item) => item.lessonId === lesson.id)) {
          await transaction.insert(lessonFlashcards).values({ id: generateId(), lessonId, imageFileId: card.imageFileId, english: card.english, vietnamese: card.vietnamese, meaning: card.meaning, sortOrder: card.sortOrder });
        }
      }
      if (assignment) await transaction.insert(assignments).values({ id: generateId(), activityId, dueDate: shiftDate(assignment.dueDate), cutoffDate: shiftDate(assignment.cutoffDate), maxFileSize: assignment.maxFileSize, allowedFileTypes: assignment.allowedFileTypes, maxGrade: assignment.maxGrade, submissionType: assignment.submissionType, allowResubmit: assignment.allowResubmit, materialVideoUrl: assignment.materialVideoUrl });
      if (quiz) {
        const quizId = generateId();
        await transaction.insert(quizzes).values({ id: quizId, activityId, title: quiz.title, description: quiz.description, timeLimit: quiz.timeLimit, dueDate: shiftDate(quiz.dueDate), maxAttempts: quiz.maxAttempts, passingGrade: quiz.passingGrade, visible: false });
        for (const question of questionsToCopy.filter((item) => item.quizId === quiz.id)) {
          const questionId = generateId();
          await transaction.insert(questions).values({ id: questionId, quizId, type: question.type, text: question.text, points: question.points, sortOrder: question.sortOrder, explanation: question.explanation });
          for (const option of optionsToCopy.filter((item) => item.questionId === question.id)) await transaction.insert(questionOptions).values({ id: generateId(), questionId, text: option.text, isCorrect: option.isCorrect, sortOrder: option.sortOrder });
        }
      }
      const prerequisiteActivityId = activity.prerequisiteActivityId ? activityIdsBySource.get(activity.prerequisiteActivityId) ?? null : null;
      if (prerequisiteActivityId) await transaction.update(activities).set({ prerequisiteActivityId }).where(eq(activities.id, activityId));
    }
  });
  await logAudit(actor.id, 'course.section_copied', 'course_section', copiedId, { sourceSectionId: section.id, sourceCourseId: courseId, targetCourseId, activities: activitiesToCopy.length, dateShiftDays });
  invalidateUserLearningCache(actor.id, ['courses'], ['courses']);
  redirect(`/courses/${targetCourseId}`);
}

export async function createAssignmentAction(input: unknown) {
  const user = await requireUser();
  let candidate = input;
  let formData: FormData | null = null;
  if (input instanceof FormData) {
    formData = input;
    try {
      candidate = JSON.parse(String(input.get('payload') ?? ''));
    } catch {
      return { success: false as const, error: 'validation' };
    }
  }

  const parsed = assignmentCreatorSchema.safeParse(candidate);
  if (!parsed.success) return { success: false as const, error: 'validation', issues: parsed.error.flatten().fieldErrors };
  const value = parsed.data;
  const sectionCourseId = await getCourseIdForSection(value.sectionId);
  if (!sectionCourseId || sectionCourseId !== value.courseId) return { success: false as const, error: 'section' };
  await requireCourseRole(user.id, value.courseId, ['teacher']);
  if (value.groupId && !await db.select({ id: courseGroups.id }).from(courseGroups).where(and(eq(courseGroups.id, value.groupId), eq(courseGroups.courseId, value.courseId))).get()) return { success: false as const, error: 'group' };

  const materialEntry = formData?.get('materialVideo');
  const materialFile = materialEntry instanceof File && materialEntry.size > 0 ? materialEntry : null;
  if ((materialEntry instanceof File && materialEntry.name && !materialFile) || (materialFile && value.materialVideoUrl)) {
    return { success: false as const, error: 'material' };
  }
  const materialMimeType = materialFile ? getAssignmentMaterialVideoType(materialFile) : null;
  if (materialFile && (
    !materialMimeType
    || materialFile.size > MAX_ASSIGNMENT_MATERIAL_VIDEO_BYTES
    || detectAssignmentMaterialVideo(new Uint8Array(await materialFile.slice(0, 16).arrayBuffer())) !== materialMimeType
  )) {
    return { success: false as const, error: 'material' };
  }

  const policy = {
    recording: { submissionType: 'file', allowedFileTypes: 'mp3,m4a,wav,webm', maxFileSize: 20 * 1024 * 1024 },
    written: { submissionType: 'text', allowedFileTypes: '*', maxFileSize: 20 * 1024 * 1024 },
    upload: { submissionType: 'file', allowedFileTypes: 'pdf,doc,docx,png,jpg,jpeg', maxFileSize: 20 * 1024 * 1024 },
    combined: { submissionType: 'both', allowedFileTypes: 'pdf,doc,docx,png,jpg,jpeg', maxFileSize: 20 * 1024 * 1024 },
  }[value.intent];
  const existing = await db.select({ sortOrder: activities.sortOrder }).from(activities).where(eq(activities.sectionId, value.sectionId)).orderBy(desc(activities.sortOrder)).get();
  const activityId = generateId();
  const assignmentId = generateId();
  const dueDate = value.dueDate ? parseDateTimeLocal(value.dueDate, user.timezone) : null;
  if (value.dueDate && !dueDate) return { success: false as const, error: 'date' };
  const materialId = materialFile ? generateId() : null;
  const materialExtension = materialFile?.name.split('.').pop()?.toLowerCase();
  const materialStorageKey = materialId && materialExtension ? `assignment-material-${materialId}.${materialExtension}` : null;

  try {
    if (materialFile && materialStorageKey) await savePrivateFile(materialStorageKey, materialFile);
    await db.transaction(async (transaction) => {
      if (materialFile && materialId && materialStorageKey && materialMimeType) {
        await transaction.insert(files).values({ id: materialId, uploadedBy: user.id, originalName: materialFile.name, storageKey: materialStorageKey, fileSize: materialFile.size, mimeType: materialMimeType });
      }
      await transaction.insert(activities).values({ id: activityId, sectionId: value.sectionId, groupId: value.groupId || null, type: 'assignment', title: value.title, description: value.description, sortOrder: (existing?.sortOrder ?? -1) + 1, visible: value.publishNow, completionMode: 'submission' });
      await transaction.insert(assignments).values({ id: assignmentId, activityId, dueDate, cutoffDate: null, maxFileSize: policy.maxFileSize, allowedFileTypes: policy.allowedFileTypes, maxGrade: value.isGraded ? value.maxGrade : 0, submissionType: policy.submissionType, allowResubmit: value.allowResubmit, materialVideoUrl: value.materialVideoUrl || null, materialFileId: materialId });
    });
  } catch {
    if (materialStorageKey) await deletePrivateFile(materialStorageKey).catch(() => undefined);
    return { success: false as const, error: 'storage' };
  }
  await logAudit(user.id, 'assignment.created', 'assignment', assignmentId, { courseId: value.courseId, sectionId: value.sectionId, activityId, visible: value.publishNow, intent: value.intent });
  invalidateUserLearningCache(user.id, ['courses', 'calendar'], ['courses']);
  return { success: true as const, assignmentId, activityId, href: `/assignments/${assignmentId}` };
}

const deleteActivitySchema = z.object({ activityId: z.string().trim().min(1).max(64) });

export async function deleteActivityAction(input: unknown) {
  const parsed = deleteActivitySchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: 'invalid' };

  const user = await requireUser();
  const activity = await db
    .select({ id: activities.id, type: activities.type, courseId: courseSections.courseId })
    .from(activities)
    .innerJoin(courseSections, eq(courseSections.id, activities.sectionId))
    .where(eq(activities.id, parsed.data.activityId))
    .get();
  if (!activity) return { success: false as const, error: 'not_found' };

  await requireCourseRole(user.id, activity.courseId, ['teacher']);
  const [flashcardFiles, submissionFilesForActivity, materialFiles] = await Promise.all([
    db.select({ id: files.id, storageKey: files.storageKey })
      .from(files)
      .innerJoin(lessonFlashcards, eq(lessonFlashcards.imageFileId, files.id))
      .innerJoin(lessons, eq(lessons.id, lessonFlashcards.lessonId))
      .where(eq(lessons.activityId, activity.id))
      .all(),
    db.select({ id: files.id, storageKey: files.storageKey })
      .from(files)
      .innerJoin(submissionFiles, eq(submissionFiles.fileId, files.id))
      .innerJoin(submissions, eq(submissions.id, submissionFiles.submissionId))
      .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
      .where(eq(assignments.activityId, activity.id))
      .all(),
    db.select({ id: files.id, storageKey: files.storageKey })
      .from(files)
      .innerJoin(assignments, eq(assignments.materialFileId, files.id))
      .where(eq(assignments.activityId, activity.id))
      .all(),
  ]);
  const candidateFiles = [...new Map([...flashcardFiles, ...submissionFilesForActivity, ...materialFiles].map((file) => [file.id, file])).values()];

  const orphanedStorageKeys = await db.transaction(async (transaction) => {
    await transaction.delete(activities).where(eq(activities.id, activity.id));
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
  await logAudit(user.id, 'activity.deleted', 'activity', activity.id, { courseId: activity.courseId, type: activity.type });
  invalidateUserLearningCache(user.id, ['courses', 'grades'], ['courses', 'grades']);
  return { success: true as const, courseId: activity.courseId };
}

export async function createLessonAction(input: unknown) {
  const user = await requireUser();
  let candidate = input;
  let formData: FormData | null = null;

  if (input instanceof FormData) {
    formData = input;
    try {
      candidate = JSON.parse(String(input.get('payload') ?? ''));
    } catch {
      return { success: false as const, error: 'validation' };
    }
  }

  const parsed = lessonCreatorSchema.safeParse(candidate);
  if (!parsed.success) {
    return { success: false as const, error: 'validation', issues: parsed.error.flatten().fieldErrors };
  }

  const value = parsed.data;
  const sectionCourseId = await getCourseIdForSection(value.sectionId);
  if (!sectionCourseId || sectionCourseId !== value.courseId) {
    return { success: false as const, error: 'section' };
  }
  await requireCourseRole(user.id, value.courseId, ['teacher']);

  if (value.groupId) {
    const group = await db.select({ id: courseGroups.id }).from(courseGroups).where(and(
      eq(courseGroups.id, value.groupId),
      eq(courseGroups.courseId, value.courseId),
    )).get();
    if (!group) return { success: false as const, error: 'group' };
  }

  const validatedImages = new Map<number, {
    id: string;
    file: File;
    mimeType: string;
    storageKey: string;
  }>();
  if (value.kind === 'flashcard' && formData) {
    const imageEntries = Array.from(formData.entries()).filter(
      ([key]) => key.startsWith('image-'),
    );
    for (const [key, entry] of imageEntries) {
      const index = Number(key.slice('image-'.length));
      if (!Number.isInteger(index) || index < 0 || index >= value.cards.length || !(entry instanceof File) || !entry.size || entry.size > MAX_FLASHCARD_IMAGE_BYTES) {
        return { success: false as const, error: 'image' };
      }

      const mimeType = detectFlashcardImage(
        new Uint8Array(await entry.slice(0, 16).arrayBuffer()),
      );
      const extension = entry.name.split('.').pop()?.toLowerCase();
      const validExtensions: Record<string, string[]> = {
        'image/jpeg': ['jpg', 'jpeg'],
        'image/png': ['png'],
        'image/webp': ['webp'],
      };
      if (!mimeType || (entry.type && entry.type !== mimeType) || !extension || !validExtensions[mimeType].includes(extension) || validatedImages.has(index)) {
        return { success: false as const, error: 'image' };
      }

      const id = generateId();
      validatedImages.set(index, {
        id,
        file: entry,
        mimeType,
        storageKey: `${user.id}-${id}`,
      });
    }
  }

  for (const image of validatedImages.values()) {
    await savePrivateFile(image.storageKey, image.file);
  }

  const existing = await db.select({ sortOrder: activities.sortOrder }).from(activities).where(eq(activities.sectionId, value.sectionId)).orderBy(desc(activities.sortOrder)).get();
  const activityId = generateId();
  const lessonId = generateId();

  await db.transaction(async (transaction) => {
    await transaction.insert(activities).values({
      id: activityId,
      sectionId: value.sectionId,
      groupId: value.groupId || null,
      type: 'lesson',
      title: value.title,
      description: value.description || null,
      sortOrder: (existing?.sortOrder ?? -1) + 1,
      visible: value.publishNow,
      completionMode: 'view',
    });
    await transaction.insert(lessons).values({
      id: lessonId,
      activityId,
      kind: value.kind,
      contentHtml: value.kind === 'standard' ? value.contentHtml || null : null,
      videoUrl: value.kind === 'standard' ? value.videoUrl || null : null,
      estimatedTime: value.kind === 'standard' ? value.estimatedTime ?? null : null,
    });

    if (value.kind === 'flashcard') {
      for (const [index, card] of value.cards.entries()) {
        const image = validatedImages.get(index);
        if (image) {
          await transaction.insert(files).values({
            id: image.id,
            uploadedBy: user.id,
            originalName: image.file.name,
            storageKey: image.storageKey,
            fileSize: image.file.size,
            mimeType: image.mimeType,
          });
        }
        await transaction.insert(lessonFlashcards).values({
          id: generateId(),
          lessonId,
          imageFileId: image?.id ?? null,
          english: card.english,
          vietnamese: card.vietnamese,
          meaning: card.meaning,
          sortOrder: card.sortOrder,
        });
      }
    }
  });

  await logAudit(user.id, 'lesson.created', 'lesson', lessonId, {
    courseId: value.courseId,
    sectionId: value.sectionId,
    activityId,
    visible: value.publishNow,
    kind: value.kind,
  });
  invalidateUserLearningCache(user.id, ['courses', 'calendar'], ['courses']);
  return { success: true as const, lessonId, activityId, href: `/lessons/${activityId}` };
}

export async function addActivityAction(formData: FormData) {
  const user = await requireUser();
  const sectionId = String(formData.get("sectionId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "lesson");
  const groupId = String(formData.get('groupId') ?? '').trim() || null;
  const courseId = String(formData.get("courseId") ?? "");
  const allowedTypes = ['lesson', 'assignment', 'quiz', 'forum', 'attendance', 'survey', 'live_class'];

  if (!sectionId || !title || !allowedTypes.includes(type)) return;
  const sectionCourseId = await getCourseIdForSection(sectionId);
  if (!sectionCourseId || (courseId && courseId !== sectionCourseId)) redirect("/courses");
  await requireCourseRole(user.id, sectionCourseId, ["teacher"]);
  if (groupId && !await db.select({ id: courseGroups.id }).from(courseGroups).where(and(eq(courseGroups.id, groupId), eq(courseGroups.courseId, sectionCourseId))).get()) redirect(`/courses/${sectionCourseId}`);

  const last = await db
    .select({ sortOrder: activities.sortOrder })
    .from(activities)
    .where(eq(activities.sectionId, sectionId))
    .orderBy(activities.sortOrder)
    .all();
  const nextOrder = (last.length > 0 ? (last[last.length - 1]?.sortOrder ?? 0) + 1 : 0);

  const activityId = generateId();
  await db.transaction(async (transaction) => {
    await transaction.insert(activities).values({ id: activityId, sectionId, type, groupId, title, sortOrder: nextOrder });
    if (type === 'assignment') await transaction.insert(assignments).values({ id: generateId(), activityId });
    else if (type === 'quiz') await transaction.insert(quizzes).values({ id: generateId(), activityId, title });
    else await transaction.insert(lessons).values({ id: generateId(), activityId, contentHtml: null });
  });

  invalidateUserLearningCache(user.id, [], ["courses"]);
  redirect(`/courses/${sectionCourseId}`);
}

export async function addCourseResourceAction(formData: FormData) {
  const user = await requireUser();
  const sectionId = String(formData.get('sectionId') ?? '').trim();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const type = String(formData.get('type') ?? '').trim();
  const title = String(formData.get('title') ?? '').trim();
  const content = String(formData.get('content') ?? '').trim() || null;
  const url = String(formData.get('url') ?? '').trim() || null;
  const allowedTypes = ['file', 'folder', 'page', 'url', 'media', 'package'];
  if (!sectionId || !title || !allowedTypes.includes(type)) redirect(`/courses/${courseId}`);
  if (url && (!URL.canParse(url) || new URL(url).protocol !== 'https:')) redirect(`/courses/${courseId}`);
  if (['file', 'url', 'media', 'package'].includes(type) && !url) redirect(`/courses/${courseId}`);
  const sectionCourseId = await getCourseIdForSection(sectionId);
  if (!sectionCourseId || sectionCourseId !== courseId) redirect('/courses');
  await requireCourseRole(user.id, courseId, ['teacher']);
  const last = await db.select({ sortOrder: courseResources.sortOrder }).from(courseResources).where(eq(courseResources.sectionId, sectionId)).orderBy(desc(courseResources.sortOrder)).get();
  const id = generateId();
  await db.insert(courseResources).values({ id, sectionId, type, title, content, url, sortOrder: (last?.sortOrder ?? -1) + 1 });
  await logAudit(user.id, 'course.resource_created', 'course_resource', id, { courseId, sectionId, type });
  invalidateUserLearningCache(user.id, ['courses'], ['courses']);
  redirect(`/courses/${courseId}`);
}

export async function setActivityAvailabilityAction(formData: FormData) {
  const actor = await requireUser();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const activityId = String(formData.get('activityId') ?? '').trim();
  const availableFromValue = String(formData.get('availableFrom') ?? '').trim();
  const availableUntilValue = String(formData.get('availableUntil') ?? '').trim();
  const prerequisiteActivityId = String(formData.get('prerequisiteActivityId') ?? '').trim() || null;
  const minimumScoreValue = String(formData.get('minimumScore') ?? '').trim();
  const profileField = String(formData.get('profileField') ?? '').trim() || null;
  const profileValue = String(formData.get('profileValue') ?? '').trim() || null;
  if (!courseId || !activityId || (profileField && !['roleId', 'campusId', 'status'].includes(profileField)) || (profileField && !profileValue)) redirect(`/courses/${courseId}`);
  const availableFrom = availableFromValue ? parseDateTimeLocal(availableFromValue, actor.timezone) : null;
  const availableUntil = availableUntilValue ? parseDateTimeLocal(availableUntilValue, actor.timezone) : null;
  const minimumScore = minimumScoreValue ? Number(minimumScoreValue) : null;
  if ((availableFrom && Number.isNaN(availableFrom.getTime())) || (availableUntil && Number.isNaN(availableUntil.getTime())) || (availableFrom && availableUntil && availableUntil <= availableFrom) || (minimumScore !== null && (!Number.isFinite(minimumScore) || minimumScore < 0 || minimumScore > 100))) redirect(`/courses/${courseId}`);
  await requireCourseRole(actor.id, courseId, ['teacher']);
  const activity = await db.select({ id: activities.id }).from(activities).innerJoin(courseSections, eq(activities.sectionId, courseSections.id)).where(and(eq(activities.id, activityId), eq(courseSections.courseId, courseId))).get();
  if (!activity || prerequisiteActivityId === activityId) redirect(`/courses/${courseId}`);
  if (prerequisiteActivityId && !await db.select({ id: activities.id }).from(activities).innerJoin(courseSections, eq(activities.sectionId, courseSections.id)).where(and(eq(activities.id, prerequisiteActivityId), eq(courseSections.courseId, courseId))).get()) redirect(`/courses/${courseId}`);
  await db.update(activities).set({ availableFrom, availableUntil, prerequisiteActivityId, minimumScore, profileField, profileValue }).where(eq(activities.id, activity.id));
  await logAudit(actor.id, 'activity.availability_changed', 'activity', activity.id, { availableFrom: availableFrom?.toISOString() ?? null, availableUntil: availableUntil?.toISOString() ?? null, prerequisiteActivityId, minimumScore, profileField, profileValue });
  invalidateUserLearningCache(actor.id, ['courses'], ['courses']);
  redirect(`/courses/${courseId}`);
}

export async function setActivityCompletionAction(formData: FormData) {
  const actor = await requireUser();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const activityId = String(formData.get('activityId') ?? '').trim();
  const completionMode = String(formData.get('completionMode') ?? '').trim();
  const thresholdValue = String(formData.get('completionThreshold') ?? '').trim();
  if (!courseId || !activityId || !['automatic', 'view', 'manual', 'submission', 'passing_score', 'participation'].includes(completionMode)) redirect(`/courses/${courseId}`);
  const completionThreshold = thresholdValue ? Number(thresholdValue) : null;
  if (completionThreshold !== null && (!Number.isFinite(completionThreshold) || completionThreshold < 0 || completionThreshold > 100)) redirect(`/courses/${courseId}`);
  await requireCourseRole(actor.id, courseId, ['teacher']);
  const activity = await db.select({ id: activities.id }).from(activities).innerJoin(courseSections, eq(activities.sectionId, courseSections.id)).where(and(eq(activities.id, activityId), eq(courseSections.courseId, courseId))).get();
  if (!activity) redirect(`/courses/${courseId}`);
  await db.update(activities).set({ completionMode, completionThreshold }).where(eq(activities.id, activity.id));
  await logAudit(actor.id, 'activity.completion_changed', 'activity', activity.id, { completionMode, completionThreshold });
  invalidateUserLearningCache(actor.id, ['courses'], ['courses']);
  redirect(`/courses/${courseId}`);
}

export async function enrollAction(formData: FormData) {
  const user = await requireUser();
  const courseId = String(formData.get("courseId") ?? "");
  if (!courseId) return;
  const course = await getVisibleCourse(courseId);
  if (!course) redirect("/courses");

  // Check not already enrolled
  const existing = await db.query.enrollments.findFirst({
    where: and(eq(enrollments.userId, user.id), eq(enrollments.courseId, courseId)),
  });

  if (existing) redirect(`/courses/${courseId}`);

  await db.insert(enrollments).values({
    id: generateId(),
    userId: user.id,
    courseId,
    role: "student",
    status: "active",
    source: 'self',
  });

  await logAudit(user.id, 'enrollment.created', 'enrollment', courseId, { courseId, source: 'self' });
  invalidateUserLearningCache(user.id, ["courses", "calendar"], ["courses"]);
  redirect(`/courses/${courseId}`);
}

export async function manageEnrollmentAction(formData: FormData) {
  const actor = await requireUser();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const role = String(formData.get('role') ?? 'student');
  const status = String(formData.get('status') ?? 'active');
  const effectiveFromValue = String(formData.get('effectiveFrom') ?? '').trim();
  const effectiveUntilValue = String(formData.get('effectiveUntil') ?? '').trim();
  if (!courseId || !email || !['student', 'teacher'].includes(role) || !['pending', 'active', 'suspended', 'ended', 'cancelled'].includes(status)) redirect(`/courses/${courseId}`);
  const effectiveFrom = effectiveFromValue ? parseDateTimeLocal(effectiveFromValue, actor.timezone) : null;
  const effectiveUntil = effectiveUntilValue ? parseDateTimeLocal(effectiveUntilValue, actor.timezone) : null;
  if ((effectiveFrom && Number.isNaN(effectiveFrom.getTime())) || (effectiveUntil && Number.isNaN(effectiveUntil.getTime())) || (effectiveFrom && effectiveUntil && effectiveUntil <= effectiveFrom)) redirect(`/courses/${courseId}`);
  await requireCourseRole(actor.id, courseId, ['teacher']);
  const target = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).get();
  if (!target) redirect(`/courses/${courseId}`);
  const existing = await db.select().from(enrollments).where(and(eq(enrollments.userId, target.id), eq(enrollments.courseId, courseId))).orderBy(desc(enrollments.enrolledAt)).get();
  const values = { role, status, effectiveFrom, effectiveUntil, endedAt: ['ended', 'cancelled'].includes(status) ? new Date() : null };
  let enrollmentId: string;
  if (existing && !['ended', 'cancelled'].includes(existing.status)) {
    enrollmentId = existing.id;
    await db.update(enrollments).set(values).where(eq(enrollments.id, existing.id));
  } else {
    enrollmentId = generateId();
    await db.insert(enrollments).values({ id: enrollmentId, userId: target.id, courseId, source: 'manual', ...values });
  }
  await logAudit(actor.id, 'enrollment.updated', 'enrollment', enrollmentId, { userId: target.id, courseId, role, status, effectiveFrom: effectiveFrom?.toISOString() ?? null, effectiveUntil: effectiveUntil?.toISOString() ?? null });
  invalidateUserLearningCache(target.id, ['courses', 'calendar'], ['courses']);
  redirect(`/courses/${courseId}`);
}

const addStudentToCourseSchema = z.object({
  courseId: z.string().trim().min(1).max(64),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
});

export async function addStudentToCourseAction(formData: FormData) {
  const actor = await requireUser();
  const parsed = addStudentToCourseSchema.safeParse({
    courseId: formData.get('courseId'),
    email: formData.get('email'),
  });
  if (!parsed.success) return redirectWithActionError(actor.id, `/courses/${String(formData.get('courseId') ?? '')}`, 'validation', 'course.student_add_failed');

  await requireCourseRole(actor.id, parsed.data.courseId, ['teacher']);
  const student = await db.select({ id: users.id, roleId: users.roleId }).from(users).where(eq(users.email, parsed.data.email)).get();
  if (!student || student.roleId !== 'student') {
    return redirectWithActionError(actor.id, `/courses/${parsed.data.courseId}`, 'student', 'course.student_add_failed');
  }

  const existing = await db.select({ id: enrollments.id }).from(enrollments)
    .where(and(eq(enrollments.userId, student.id), eq(enrollments.courseId, parsed.data.courseId)))
    .orderBy(desc(enrollments.enrolledAt))
    .get();
  let enrollmentId: string;
  if (existing) {
    enrollmentId = existing.id;
    await db.update(enrollments).set({ role: 'student', status: 'active', effectiveFrom: null, effectiveUntil: null, endedAt: null }).where(eq(enrollments.id, existing.id));
  } else {
    enrollmentId = generateId();
    await db.insert(enrollments).values({ id: enrollmentId, userId: student.id, courseId: parsed.data.courseId, role: 'student', status: 'active', source: 'manual' });
  }

  await logAudit(actor.id, 'enrollment.student_added', 'enrollment', enrollmentId, { courseId: parsed.data.courseId, userId: student.id });
  invalidateUserLearningCache(student.id, ['courses', 'calendar'], ['courses']);
  redirect(`/courses/${parsed.data.courseId}`);
}

export async function setCourseStatusAction(formData: FormData) {
  const actor = await requireUser();
  const courseId = String(formData.get('courseId') ?? '').trim();
  const status = String(formData.get('status') ?? '').trim();
  if (!courseId || !['draft', 'published', 'hidden'].includes(status)) redirect('/courses');
  await requireCourseRole(actor.id, courseId, ['teacher']);
  await db.update(courses).set({
    status: status as 'draft' | 'published' | 'hidden',
    visible: status === 'published',
    updatedAt: new Date(),
  }).where(eq(courses.id, courseId));
  await logAudit(actor.id, 'course.status_changed', 'course', courseId, { status });
  invalidateUserLearningCache(actor.id, ['courses'], ['courses']);
  redirect(`/courses/${courseId}`);
}

export async function archiveCourseAction(formData: FormData) {
  const user = await requireUser();
  await requireCapability('course.archive');
  const courseId = String(formData.get('courseId') ?? '');
  if (!courseId) redirect('/courses');
  await db.update(courses).set({ status: 'archived', archivedAt: new Date(), archivedBy: user.id, visible: false, updatedAt: new Date() }).where(eq(courses.id, courseId));
  await logAudit(user.id, 'course.archived', 'course', courseId);
  redirect('/courses');
}

export async function restoreCourseAction(formData: FormData) {
  const user = await requireUser();
  await requireCapability('course.archive');
  const courseId = String(formData.get('courseId') ?? '');
  if (!courseId) redirect('/courses');
  await db.update(courses).set({ status: 'draft', archivedAt: null, archivedBy: null, visible: false, updatedAt: new Date() }).where(eq(courses.id, courseId));
  await logAudit(user.id, 'course.restored', 'course', courseId);
  redirect('/courses');
}

const deleteArchivedCourseSchema = z.object({
  courseId: z.string().trim().min(1).max(64),
  confirmationTitle: z.string().trim().min(1).max(240),
});

export async function deleteArchivedCourseAction(formData: FormData) {
  const actor = await requireUser();
  const parsed = deleteArchivedCourseSchema.safeParse({
    courseId: formData.get('courseId'),
    confirmationTitle: formData.get('confirmationTitle'),
  });
  if (!parsed.success) return redirectWithActionError(actor.id, '/courses', 'validation', 'course.delete_failed');
  await requireCapability('course.delete', parsed.data.courseId);

  const course = await db.select().from(courses).where(eq(courses.id, parsed.data.courseId)).get();
  if (!course || course.status !== 'archived' || !course.archivedAt || parsed.data.confirmationTitle !== course.title) {
    return redirectWithActionError(actor.id, '/courses', 'confirmation', 'course.delete_failed');
  }

  const [sectionRows, enrollmentRows, submissionFileRows, flashcardFileRows, materialFileRows] = await Promise.all([
    db.select({ id: courseSections.id }).from(courseSections).where(eq(courseSections.courseId, course.id)).all(),
    db.select({ id: enrollments.id }).from(enrollments).where(eq(enrollments.courseId, course.id)).all(),
    db.select({ id: files.id, storageKey: files.storageKey }).from(files)
      .innerJoin(submissionFiles, eq(submissionFiles.fileId, files.id))
      .innerJoin(submissions, eq(submissions.id, submissionFiles.submissionId))
      .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
      .innerJoin(activities, eq(activities.id, assignments.activityId))
      .innerJoin(courseSections, eq(courseSections.id, activities.sectionId))
      .where(eq(courseSections.courseId, course.id)).all(),
    db.select({ id: files.id, storageKey: files.storageKey }).from(files)
      .innerJoin(lessonFlashcards, eq(lessonFlashcards.imageFileId, files.id))
      .innerJoin(lessons, eq(lessons.id, lessonFlashcards.lessonId))
      .innerJoin(activities, eq(activities.id, lessons.activityId))
      .innerJoin(courseSections, eq(courseSections.id, activities.sectionId))
      .where(eq(courseSections.courseId, course.id)).all(),
    db.select({ id: files.id, storageKey: files.storageKey }).from(files)
      .innerJoin(assignments, eq(assignments.materialFileId, files.id))
      .innerJoin(activities, eq(activities.id, assignments.activityId))
      .innerJoin(courseSections, eq(courseSections.id, activities.sectionId))
      .where(eq(courseSections.courseId, course.id)).all(),
  ]);
  const candidateFiles = [...new Map([...submissionFileRows, ...flashcardFileRows, ...materialFileRows].map((file) => [file.id, file])).values()];

  const orphanedStorageKeys = await db.transaction(async (transaction) => {
    await transaction.delete(roleCapabilities).where(and(eq(roleCapabilities.scopeType, 'course'), eq(roleCapabilities.scopeId, course.id)));
    await transaction.delete(userRoleAssignments).where(and(eq(userRoleAssignments.scopeType, 'course'), eq(userRoleAssignments.scopeId, course.id)));
    await transaction.delete(courses).where(eq(courses.id, course.id));

    const candidateIds = candidateFiles.map((file) => file.id);
    const remainingSubmissionRefs = candidateIds.length
      ? await transaction.select({ fileId: submissionFiles.fileId }).from(submissionFiles).where(inArray(submissionFiles.fileId, candidateIds)).all()
      : [];
    const [remainingFlashcardRefs, remainingMaterialRefs] = candidateIds.length
      ? await Promise.all([
        transaction.select({ fileId: lessonFlashcards.imageFileId }).from(lessonFlashcards).where(inArray(lessonFlashcards.imageFileId, candidateIds)).all(),
        transaction.select({ fileId: assignments.materialFileId }).from(assignments).where(inArray(assignments.materialFileId, candidateIds)).all(),
      ])
      : [[], []];
    const referencedIds = new Set([...remainingSubmissionRefs, ...remainingFlashcardRefs, ...remainingMaterialRefs].map((row) => row.fileId).filter(Boolean));
    const orphanedFiles = candidateFiles.filter((file) => !referencedIds.has(file.id));
    if (orphanedFiles.length) await transaction.delete(files).where(inArray(files.id, orphanedFiles.map((file) => file.id)));

    await transaction.insert(auditLog).values({
      id: generateId(),
      actorId: actor.id,
      action: 'course.permanently_deleted',
      entityType: 'course',
      entityId: course.id,
      metadata: JSON.stringify({ title: course.title, code: course.code, sections: sectionRows.length, enrollments: enrollmentRows.length, filesDeleted: orphanedFiles.length }),
    });
    return orphanedFiles.map((file) => file.storageKey);
  });

  await Promise.allSettled(orphanedStorageKeys.map((storageKey) => deletePrivateFile(storageKey)));
  invalidateUserLearningCache(actor.id, ['courses', 'grades', 'calendar'], ['courses', 'grades', 'calendar']);
  redirect('/courses');
}
