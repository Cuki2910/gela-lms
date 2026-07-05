import { db } from "@/server/db";
import { parentStudentLinks } from "@/server/db/schema/parent_child";
import { users } from "@/server/db/schema/users";
import { getStudentGradesSummary } from "../gradebook/queries";
import { getCalendarEvents } from "../calendar/queries";
import { eq } from "drizzle-orm";

export async function getParentStudents(parentId: string) {
  const links = await db.query.parentStudentLinks.findMany({
    where: eq(parentStudentLinks.parentId, parentId),
  });

  const students = [];
  for (const link of links) {
    const studentUser = await db.query.users.findFirst({
      where: eq(users.id, link.studentId),
    });
    if (studentUser) {
      students.push({
        id: studentUser.id,
        name: studentUser.name || "Học sinh",
        email: studentUser.email,
        relationship: link.relationship,
      });
    }
  }

  return students;
}

export async function getStudentReportCard(studentId: string) {
  const gradebookSummary = await getStudentGradesSummary(studentId);
  const calendarEvts = await getCalendarEvents();

  // ponytail: mockProgress — replace with real enrollment+completion query when course progress tracking lands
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
