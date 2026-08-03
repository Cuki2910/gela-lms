import 'server-only';

import { and, eq, inArray } from 'drizzle-orm';

import { db } from '@/server/db';
import { courseSections } from '@/server/db/schema/courses';
import { activities } from '@/server/db/schema/lessons';

export async function getGradeReleaseActivities(courseId: string) {
  return db
    .select({ id: activities.id, title: activities.title, type: activities.type, released: activities.gradesReleased })
    .from(activities)
    .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
    .where(and(eq(courseSections.courseId, courseId), inArray(activities.type, ['assignment', 'quiz'])))
    .all();
}
