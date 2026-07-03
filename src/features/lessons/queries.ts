import { db } from "@/server/db";
import { courses, courseSections } from "@/server/db/schema/courses";
import { activities, lessons, activityCompletion } from "@/server/db/schema/lessons";
import { users } from "@/server/db/schema/users";
import { eq, and } from "drizzle-orm";

const MOCK_USER_ID = "khang-id";

// Helper to seed a mock lesson if it doesn't exist
export async function getOrCreateLesson(lessonId: string) {
  try {
    let existingLesson = await db.query.lessons.findFirst({
      where: eq(lessons.id, lessonId),
    });

    if (!existingLesson) {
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

      // Ensure mock course exists
      const courseId = "english-1";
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

      // Ensure sections exist
      const section34Id = "sec-34";
      const section34Exists = await db.query.courseSections.findFirst({
        where: eq(courseSections.id, section34Id),
      });
      if (!section34Exists) {
        await db.insert(courseSections).values({
          id: section34Id,
          courseId: courseId,
          title: "Tuần 34",
          summary: "Chương trình học Tuần 34",
          sortOrder: 1,
        });
      }

      const section35Id = "sec-35";
      const section35Exists = await db.query.courseSections.findFirst({
        where: eq(courseSections.id, section35Id),
      });
      if (!section35Exists) {
        await db.insert(courseSections).values({
          id: section35Id,
          courseId: courseId,
          title: "Tuần 35",
          summary: "Chương trình học Tuần 35",
          sortOrder: 2,
        });
      }

      // Seed the two mock lessons
      // Lesson 1: Daily Routines & Actions (Tuần 34)
      const activity1Id = "act-lesson-1";
      const act1Exists = await db.query.activities.findFirst({
        where: eq(activities.id, activity1Id),
      });
      if (!act1Exists) {
        await db.insert(activities).values({
          id: activity1Id,
          sectionId: section34Id,
          type: "lesson",
          title: "Lesson 2: Daily Routines & Actions",
          description: "Xem video phát âm từ vựng chỉ hoạt động hàng ngày.",
          sortOrder: 1,
        });

        await db.insert(lessons).values({
          id: "lesson-1",
          activityId: activity1Id,
          videoUrl: "https://www.youtube.com/embed/eUXkj6j6Ezw", // Playful kid video
          contentHtml: `
            <div class="space-y-4">
              <p class="font-bold text-lg text-gray-800">Từ vựng hôm nay (Today's Vocabulary):</p>
              <ul class="list-disc pl-5 space-y-2 text-gray-700 font-semibold">
                <li>🦷 <span class="text-[#72bf44]">Brush teeth</span>: Đánh răng</li>
                <li>🧼 <span class="text-[#72bf44]">Wash face</span>: Rửa mặt</li>
                <li>🍽️ <span class="text-[#72bf44]">Eat breakfast</span>: Ăn sáng</li>
                <li>🎒 <span class="text-[#72bf44]">Go to school</span>: Đi học</li>
              </ul>
              <p class="text-sm text-gray-500 pt-2">Bé hãy nghe nhạc và nhại lại theo phát âm của video trên nhé!</p>
            </div>
          `,
          videoDuration: 120,
          estimatedTime: 10,
        });
      }

      // Lesson 2: In the Classroom (Tuần 35)
      const activity2Id = "act-lesson-2";
      const act2Exists = await db.query.activities.findFirst({
        where: eq(activities.id, activity2Id),
      });
      if (!act2Exists) {
        await db.insert(activities).values({
          id: activity2Id,
          sectionId: section35Id,
          type: "lesson",
          title: "Lesson 1: In the Classroom",
          description: "Học từ vựng về đồ dùng học tập trong lớp.",
          sortOrder: 1,
        });

        await db.insert(lessons).values({
          id: "lesson-2",
          activityId: activity2Id,
          videoUrl: "https://www.youtube.com/embed/VzRoo-XWk10",
          contentHtml: `
            <div class="space-y-4">
              <p class="font-bold text-lg text-gray-800">Đồ dùng học tập (Classroom items):</p>
              <ul class="list-disc pl-5 space-y-2 text-gray-700 font-semibold">
                <li>🎒 <span class="text-[#72bf44]">School bag</span>: Cặp sách</li>
                <li>✏️ <span class="text-[#72bf44]">Pencil</span>: Bút chì</li>
                <li>📏 <span class="text-[#72bf44]">Ruler</span>: Thước kẻ</li>
                <li>📖 <span class="text-[#72bf44]">Book</span>: Sách</li>
              </ul>
            </div>
          `,
          videoDuration: 180,
          estimatedTime: 15,
        });
      }

      existingLesson = await db.query.lessons.findFirst({
        where: eq(lessons.id, lessonId),
      });
    }

    return existingLesson;
  } catch (error) {
    console.error("Error in getOrCreateLesson:", error);
    return null;
  }
}

export async function getLessonDetails(lessonId: string) {
  const lessonObj = await getOrCreateLesson(lessonId);
  if (!lessonObj) return null;

  const activity = await db.query.activities.findFirst({
    where: eq(activities.id, lessonObj.activityId),
  });

  if (!activity) return null;

  const completion = await db.query.activityCompletion.findFirst({
    where: and(
      eq(activityCompletion.activityId, activity.id),
      eq(activityCompletion.userId, MOCK_USER_ID)
    ),
  });

  return {
    ...lessonObj,
    activity,
    completed: !!completion,
  };
}
