import { hasCapability } from '@/server/auth/authorization';
import { db } from '@/server/db';
import { courses } from '@/server/db/schema/courses';

export async function getAccessibleReportCourseIds(courseId?: string | null) {
  if (courseId) return await hasCapability('report.read', courseId) ? [courseId] : [];
  if (await hasCapability('report.read')) return null;

  const rows = await db.select({ id: courses.id }).from(courses).all();
  const allowed = await Promise.all(rows.map((course) => hasCapability('report.read', course.id)));
  return rows.filter((_, index) => allowed[index]).map((course) => course.id);
}
