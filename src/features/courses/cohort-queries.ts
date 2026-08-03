import 'server-only';

import { desc, eq } from 'drizzle-orm';

import { db } from '@/server/db';
import { cohortCourseEnrollments, cohortMembers, cohorts } from '@/server/db/schema/cohorts';
import { courses } from '@/server/db/schema/courses';

export async function getCohorts() {
  const [rows, members, mappings] = await Promise.all([db.select().from(cohorts).orderBy(desc(cohorts.createdAt)).all(), db.select().from(cohortMembers).all(), db.select().from(cohortCourseEnrollments).all()]);
  return rows.map((cohort) => ({ ...cohort, memberCount: members.filter((member) => member.cohortId === cohort.id && member.status === 'active').length, mappingCount: mappings.filter((mapping) => mapping.cohortId === cohort.id).length }));
}

export async function getCohortDetails(cohortId: string) {
  const [members, mappings] = await Promise.all([db.select().from(cohortMembers).where(eq(cohortMembers.cohortId, cohortId)).all(), db.select({ id: cohortCourseEnrollments.id, courseId: cohortCourseEnrollments.courseId, courseTitle: courses.title, role: cohortCourseEnrollments.role, status: cohortCourseEnrollments.status, effectiveFrom: cohortCourseEnrollments.effectiveFrom, effectiveUntil: cohortCourseEnrollments.effectiveUntil }).from(cohortCourseEnrollments).innerJoin(courses, eq(cohortCourseEnrollments.courseId, courses.id)).where(eq(cohortCourseEnrollments.cohortId, cohortId)).all()]);
  return { members, mappings };
}
