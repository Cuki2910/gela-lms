import { db } from "@/server/db";
import { courses, courseSections } from "@/server/db/schema/courses";
import { activities } from "@/server/db/schema/lessons";
import { assignments, submissions, submissionFiles } from "@/server/db/schema/assignments";
import { files } from "@/server/db/schema/files";
import { users } from "@/server/db/schema/users";
import { eq, and } from "drizzle-orm";

const MOCK_USER_ID = "khang-id";

// Helper to seed a mock assignment if it doesn't exist
export async function getOrCreateAssignment(assignmentId: string) {
  try {
    let existingAssignment = await db.query.assignments.findFirst({
      where: eq(assignments.id, assignmentId),
    });

    if (!existingAssignment) {
      // Ensure mock user exists
      const userExists = await db.query.users.findFirst({
        where: eq(users.id, MOCK_USER_ID),
      });
      if (!userExists) {
        await db.insert(users).values({
          id: MOCK_USER_ID,
          name: "Khang Nguyễn Phúc",
          email: "khangnp@gela.edu.vn",
        });
      }

      // Ensure mock course/section exist
      const courseId = "english-1";
      const section34Id = "sec-34";

      const courseExists = await db.query.courses.findFirst({
        where: eq(courses.id, courseId),
      });
      if (!courseExists) {
        await db.insert(courses).values({
          id: courseId,
          title: "Grade 1 English",
          description: "Học Tiếng Anh tích hợp cho học sinh lớp 1.",
        });
      }

      const sectionExists = await db.query.courseSections.findFirst({
        where: eq(courseSections.id, section34Id),
      });
      if (!sectionExists) {
        await db.insert(courseSections).values({
          id: section34Id,
          courseId: courseId,
          title: "Tuần 34",
          summary: "Chương trình học Tuần 34",
          sortOrder: 1,
        });
      }

      // Create activity for the assignment
      const activityId = "act-assign-1";
      const actExists = await db.query.activities.findFirst({
        where: eq(activities.id, activityId),
      });
      if (!actExists) {
        await db.insert(activities).values({
          id: activityId,
          sectionId: section34Id,
          type: "assignment",
          title: "Bài tập về nhà: Nghe & Nhắc lại (Audio) 🎧",
          description: "Ghi âm giọng đọc các từ vựng đã học và nộp tại đây.",
          sortOrder: 2,
        });

        // Insert assignment detail
        await db.insert(assignments).values({
          id: assignmentId,
          activityId: activityId,
          dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
          cutoffDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
          maxFileSize: 10 * 1024 * 1024, // 10MB
          allowedFileTypes: "mp3,wav,m4a,png,jpg,pdf,docx",
          maxGrade: 10.0,
          submissionType: "both", // both file and text
          allowResubmit: true,
        });
      }

      existingAssignment = await db.query.assignments.findFirst({
        where: eq(assignments.id, assignmentId),
      });
    }

    return existingAssignment;
  } catch (error) {
    console.error("Error in getOrCreateAssignment:", error);
    return null;
  }
}

export async function getAssignmentDetails(assignmentId: string) {
  const assignment = await getOrCreateAssignment(assignmentId);
  if (!assignment) return null;

  const activity = await db.query.activities.findFirst({
    where: eq(activities.id, assignment.activityId),
  });

  return {
    ...assignment,
    activity,
  };
}

export async function getStudentSubmission(assignmentId: string) {
  const submission = await db.query.submissions.findFirst({
    where: and(
      eq(submissions.assignmentId, assignmentId),
      eq(submissions.userId, MOCK_USER_ID)
    ),
  });

  if (!submission) return null;

  // Fetch associated files
  const subFiles = await db.query.submissionFiles.findMany({
    where: eq(submissionFiles.submissionId, submission.id),
  });

  const fileIds = subFiles.map(sf => sf.fileId);
  const attachedFiles = fileIds.length > 0 ? await db.query.files.findMany({
    where: (filesTable, { inArray }) => inArray(filesTable.id, fileIds),
  }) : [];

  return {
    ...submission,
    files: attachedFiles,
  };
}
