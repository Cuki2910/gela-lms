import { and, eq, gt, inArray, isNull, or } from "drizzle-orm";

import { db } from "@/server/db";
import { parentStudentLinks } from "@/server/db/schema/parent_child";
import { users } from "@/server/db/schema/users";
import { getCalendarEventsForUser } from "../calendar/queries";
import { getEnrolledCourses } from '../courses/queries';
import { getStudentGradesSummary } from "../gradebook/queries";

import { getStudentAttendanceHistory, getStudentAttendanceSummary } from '../attendance/queries';

export async function getParentStudents(parentId: string) {
  const links = await db.query.parentStudentLinks.findMany({
    where: and(eq(parentStudentLinks.parentId, parentId), eq(parentStudentLinks.approved, true), or(isNull(parentStudentLinks.expiresAt), gt(parentStudentLinks.expiresAt, new Date()))),
  });
  if (links.length === 0) return [];

  const relationshipByStudent = new Map(links.map((link) => [link.studentId, link.relationship]));
  const studentRows = await db.query.users.findMany({
    where: inArray(users.id, links.map((link) => link.studentId)),
  });

  return studentRows.map((studentUser) => ({
    id: studentUser.id,
    name: studentUser.name || "Học sinh",
    email: studentUser.email,
    relationship: relationshipByStudent.get(studentUser.id) ?? "guardian",
  }));
}

export async function getLinkableUsers() {
  const rows = await db.select({ id: users.id, name: users.name, email: users.email, roleId: users.roleId }).from(users).where(inArray(users.roleId, ['parent', 'student'])).all();
  return { parents: rows.filter((user) => user.roleId === 'parent'), students: rows.filter((user) => user.roleId === 'student') };
}

export async function getStudentReportCard(parentId: string, studentId: string) {
  const link = await db.query.parentStudentLinks.findFirst({
    where: and(eq(parentStudentLinks.parentId, parentId), eq(parentStudentLinks.studentId, studentId), eq(parentStudentLinks.approved, true), or(isNull(parentStudentLinks.expiresAt), gt(parentStudentLinks.expiresAt, new Date()))),
  });
  if (!link) return null;

  const [gradebookSummary, calendarEvts, attendance, attendanceHistory, enrolledCourses] = await Promise.all([
    getStudentGradesSummary(studentId),
    getCalendarEventsForUser(studentId),
    getStudentAttendanceSummary(studentId),
    getStudentAttendanceHistory(studentId),
    getEnrolledCourses(studentId),
  ]);

  return {
    studentId,
    progress: enrolledCourses.map((course) => ({ courseId: course.id, title: course.title, progress: course.progress })),
    grades: gradebookSummary,
    attendance,
    attendanceHistory,
    upcomingEvents: calendarEvts.slice(0, 3),
  };
}
