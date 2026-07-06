import { and, eq, inArray } from "drizzle-orm";

import { db } from "@/server/db";
import { parentStudentLinks } from "@/server/db/schema/parent_child";
import { users } from "@/server/db/schema/users";
import { getCalendarEventsForUser } from "../calendar/queries";
import { getStudentGradesSummary } from "../gradebook/queries";

export async function getParentStudents(parentId: string) {
  const links = await db.query.parentStudentLinks.findMany({
    where: eq(parentStudentLinks.parentId, parentId),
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

export async function getStudentReportCard(parentId: string, studentId: string) {
  const link = await db.query.parentStudentLinks.findFirst({
    where: and(eq(parentStudentLinks.parentId, parentId), eq(parentStudentLinks.studentId, studentId)),
  });
  if (!link) return null;

  const [gradebookSummary, calendarEvts] = await Promise.all([
    getStudentGradesSummary(studentId),
    getCalendarEventsForUser(studentId),
  ]);

  // ponytail: mockProgress ceiling = demo data only; replace with real enrollment+completion query when tracking lands.
  const mockProgress = [
    { courseId: "english-1", title: "Grade 1 English", progress: 60 },
    { courseId: "maths-science-1", title: "Grade 1 Maths & Science", progress: 25 },
  ];

  return {
    studentId,
    progress: mockProgress,
    grades: gradebookSummary,
    upcomingEvents: calendarEvts.slice(0, 3),
  };
}
