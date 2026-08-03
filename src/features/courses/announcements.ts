'use server';

import { desc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { invalidateUserLearningCache } from '@/features/learning-cache';
import { createNotifications } from '@/features/notifications/actions';
import { generateId } from '@/lib/crypto';
import { logAudit } from '@/server/audit/log';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { courseAnnouncements } from '@/server/db/schema/announcements';
import { requireCourseRole } from './access';
import { getCourseEnrollees } from './queries';

const announcementSchema = z.object({
  courseId: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(4_000),
});

export async function getCourseAnnouncements(courseId: string) {
  return db.select().from(courseAnnouncements).where(eq(courseAnnouncements.courseId, courseId)).orderBy(desc(courseAnnouncements.createdAt)).all();
}

export async function createCourseAnnouncementAction(formData: FormData) {
  const user = await requireUser();
  const parsed = announcementSchema.safeParse({ courseId: formData.get('courseId'), title: formData.get('title'), body: formData.get('body') });
  if (!parsed.success) redirect(`/courses/${String(formData.get('courseId') ?? '')}`);
  await requireCourseRole(user.id, parsed.data.courseId, ['teacher'], 'course.write');
  const id = generateId();
  await db.insert(courseAnnouncements).values({ id, authorId: user.id, ...parsed.data });
  const recipients = (await getCourseEnrollees(parsed.data.courseId)).filter((enrollment) => enrollment.status === 'active').map((enrollment) => enrollment.userId);
  await createNotifications(recipients, parsed.data.title, parsed.data.body, 'announcement');
  await logAudit(user.id, 'course.announcement_created', 'course_announcement', id, { courseId: parsed.data.courseId, recipients: recipients.length });
  invalidateUserLearningCache(user.id, ['courses'], ['courses']);
  revalidatePath(`/courses/${parsed.data.courseId}`);
  redirect(`/courses/${parsed.data.courseId}`);
}
