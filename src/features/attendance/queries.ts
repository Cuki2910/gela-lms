import 'server-only';

import { and, asc, desc, eq } from 'drizzle-orm';

import { db } from '@/server/db';
import { attendanceRecords, attendanceSessions } from '@/server/db/schema/attendance';
import { courses } from '@/server/db/schema/courses';
import { enrollments } from '@/server/db/schema/courses';
import { users } from '@/server/db/schema/users';
import { activeEnrollmentCondition } from '@/features/courses/enrollment-access';

export async function getActiveCourseStudents(courseId: string) {
  return db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.userId, users.id))
    .where(and(eq(enrollments.courseId, courseId), eq(enrollments.role, 'student'), eq(users.roleId, 'student'), activeEnrollmentCondition()))
    .orderBy(asc(users.name))
    .all();
}

export async function getAttendanceSheet(courseId: string, attendanceDate: string) {
  const session = await db.query.attendanceSessions.findFirst({
    where: and(eq(attendanceSessions.courseId, courseId), eq(attendanceSessions.attendanceDate, attendanceDate)),
  });
  const records = session
    ? await db.select().from(attendanceRecords).where(eq(attendanceRecords.sessionId, session.id)).all()
    : [];

  return { session, recordsByStudentId: new Map(records.map((record) => [record.studentId, record])) };
}

export async function getStudentCourseAttendance(courseId: string, studentId: string) {
  return db
    .select({ attendanceDate: attendanceSessions.attendanceDate, status: attendanceRecords.status, sessionStatus: attendanceSessions.status })
    .from(attendanceRecords)
    .innerJoin(attendanceSessions, eq(attendanceRecords.sessionId, attendanceSessions.id))
    .where(and(eq(attendanceSessions.courseId, courseId), eq(attendanceRecords.studentId, studentId), eq(attendanceSessions.status, 'confirmed')))
    .orderBy(desc(attendanceSessions.attendanceDate))
    .all();
}

export async function getStudentAttendanceSummary(studentId: string) {
  const records = await db
    .select({ status: attendanceRecords.status })
    .from(attendanceRecords)
    .innerJoin(attendanceSessions, eq(attendanceRecords.sessionId, attendanceSessions.id))
    .where(and(eq(attendanceRecords.studentId, studentId), eq(attendanceSessions.status, 'confirmed')))
    .all();
  const total = records.length;
  const present = records.filter((record) => record.status === 'present' || record.status === 'late').length;

  return { total, present, absent: records.filter((record) => record.status === 'absent').length, rate: total ? Math.round((present / total) * 100) : 0 };
}


export async function getStudentAttendanceHistory(studentId: string, limit = 5) {
  return db
    .select({ attendanceDate: attendanceSessions.attendanceDate, status: attendanceRecords.status, courseTitle: courses.title })
    .from(attendanceRecords)
    .innerJoin(attendanceSessions, eq(attendanceRecords.sessionId, attendanceSessions.id))
    .innerJoin(courses, eq(attendanceSessions.courseId, courses.id))
    .where(and(eq(attendanceRecords.studentId, studentId), eq(attendanceSessions.status, 'confirmed')))
    .orderBy(desc(attendanceSessions.attendanceDate))
    .limit(limit)
    .all();
}
