'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { requireCourseRole } from '@/features/courses/access';
import { invalidateUserLearningCache } from '@/features/learning-cache';
import { createNotifications } from '@/features/notifications/actions';
import { logAudit } from '@/server/audit/log';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { courseSections } from '@/server/db/schema/courses';
import { enrollments } from '@/server/db/schema/courses';
import { activities } from '@/server/db/schema/lessons';

const activityIdSchema = z.string().regex(/^[a-f0-9]{32}$/);

export async function releaseActivityGradesAction(formData: FormData) {
  const actor = await requireUser();
  const activityId = activityIdSchema.safeParse(formData.get('activityId'));
  if (!activityId.success) redirect('/courses');

  const activity = await db
    .select({ courseId: courseSections.courseId, type: activities.type })
    .from(activities)
    .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
    .where(eq(activities.id, activityId.data))
    .get();
  if (!activity || (activity.type !== 'assignment' && activity.type !== 'quiz')) redirect('/courses');

  await requireCourseRole(actor.id, activity.courseId, ['teacher'], 'grade.write');
  const now = new Date();
  await db.update(activities).set({ gradesReleased: true, gradesReleasedAt: now, gradesReleasedBy: actor.id })
    .where(eq(activities.id, activityId.data));
  await logAudit(actor.id, 'grade.released', 'activity', activityId.data, { courseId: activity.courseId });
  const recipients = await db.select({ userId: enrollments.userId }).from(enrollments).where(eq(enrollments.courseId, activity.courseId)).all();
  await createNotifications(recipients.map((recipient) => recipient.userId), 'Grades released', 'Your teacher released grades for an activity.', 'grade');
  invalidateUserLearningCache(actor.id, [], ['grades']);
  revalidatePath(`/courses/${activity.courseId}`);
  revalidatePath(`/courses/${activity.courseId}/grade-release`);
  redirect(`/courses/${activity.courseId}/grade-release`);
}
