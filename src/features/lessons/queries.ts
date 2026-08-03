import { and, eq } from 'drizzle-orm';

import { db } from '@/server/db';
import {
  activities,
  activityCompletion,
  lessonFlashcards,
  lessons,
} from '@/server/db/schema/lessons';

export async function getLessonDetails(lessonId: string, userId: string) {
  let lesson = await db.query.lessons.findFirst({
    where: eq(lessons.id, lessonId),
  });

  if (!lesson) {
    lesson = await db.query.lessons.findFirst({
      where: eq(lessons.activityId, lessonId),
    });
  }

  if (!lesson) return null;

  const activity = await db.query.activities.findFirst({
    where: eq(activities.id, lesson.activityId),
  });
  if (!activity) return null;

  const [completion, flashcards] = await Promise.all([
    db.query.activityCompletion.findFirst({
      where: and(
        eq(activityCompletion.activityId, activity.id),
        eq(activityCompletion.userId, userId),
      ),
    }),
    lesson.kind === 'flashcard'
      ? db
        .select()
        .from(lessonFlashcards)
        .where(eq(lessonFlashcards.lessonId, lesson.id))
        .orderBy(lessonFlashcards.sortOrder)
        .all()
      : Promise.resolve([]),
  ]);

  return {
    ...lesson,
    activity,
    completed: Boolean(completion),
    flashcards,
  };
}
