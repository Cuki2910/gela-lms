import { db } from "@/server/db";
import { parentStudentLinks } from "@/server/db/schema/parent_child";
import { users } from "@/server/db/schema/users";
import { enrollments, courses } from "@/server/db/schema/courses";
import { getStudentGradesSummary } from "../gradebook/queries";
import { getCalendarEvents } from "../calendar/queries";
import { eq, and } from "drizzle-orm";

const MOCK_PARENT_ID = "parent-id";
const MOCK_STUDENT_ID = "khang-id";

// Helper to seed a mock parent association if none exists
async function ensureMockParentLink() {
  try {
    // 1. Ensure parent user exists
    const parentUser = await db.query.users.findFirst({
      where: eq(users.id, MOCK_PARENT_ID),
    });
    if (!parentUser) {
      await db.insert(users).values({
        id: MOCK_PARENT_ID,
        name: "Nguyễn Phúc Hải (Phụ huynh)",
        email: "hai.np@parent.edu.vn",
      });
    }

    // 2. Ensure link exists
    const existingLink = await db.query.parentStudentLinks.findFirst({
      where: and(
        eq(parentStudentLinks.parentId, MOCK_PARENT_ID),
        eq(parentStudentLinks.studentId, MOCK_STUDENT_ID)
      ),
    });

    if (!existingLink) {
      await db.insert(parentStudentLinks).values({
        id: `link-${Date.now()}`,
        parentId: MOCK_PARENT_ID,
        studentId: MOCK_STUDENT_ID,
        relationship: "father",
      });
    }
  } catch (err) {
    console.error("Error seeding parent link:", err);
  }
}

export async function getParentStudents() {
  await ensureMockParentLink();

  const links = await db.query.parentStudentLinks.findMany({
    where: eq(parentStudentLinks.parentId, MOCK_PARENT_ID),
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

export async function getStudentReportCard(studentId = MOCK_STUDENT_ID) {
  // 1. Fetch Gradebook summary
  const gradebookSummary = await getStudentGradesSummary();

  // 2. Fetch upcoming events (filtered for student)
  const calendarEvents = await getCalendarEvents();

  // 3. Fetch courses progress
  // English course progress is 60%, Maths & Science progress is 25% (matching dashboard)
  const mockProgress = [
    { courseId: "english-1", title: "Grade 1 English", progress: 60 },
    { courseId: "maths-science-1", title: "Grade 1 Maths & Science", progress: 25 },
  ];

  return {
    studentId,
    progress: mockProgress,
    grades: gradebookSummary,
    upcomingEvents: calendarEvents.slice(0, 3), // limit 3 events
  };
}
