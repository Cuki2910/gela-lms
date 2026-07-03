import { db } from "@/server/db";
import { calendarEvents } from "@/server/db/schema/calendar";
import { courses } from "@/server/db/schema/courses";
import { eq } from "drizzle-orm";

// Helper to seed sample events if none exist
async function ensureSampleEvents() {
  try {
    const existingEvent = await db.query.calendarEvents.findFirst();

    if (!existingEvent) {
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

      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth(); // 0-indexed

      // Seed events for the current month
      await db.insert(calendarEvents).values([
        {
          id: "event-1",
          courseId: courseId,
          title: "🎒 Giờ học Online trực tuyến với Teacher John",
          description: "Bé chuẩn bị tai nghe và mic để giao tiếp tiếng Anh với thầy John nhé!",
          eventType: "live_class",
          eventDate: new Date(currentYear, currentMonth, 10, 9, 0), // 10th of current month at 9:00 AM
        },
        {
          id: "event-2",
          courseId: courseId,
          title: "📝 Hạn nộp: Bài tập ghi âm hội thoại",
          description: "Hạn chót tải file ghi âm audio nộp cho cô giáo chấm điểm.",
          eventType: "deadline",
          eventDate: new Date(currentYear, currentMonth, 15, 23, 59), // 15th of current month at 11:59 PM
        },
        {
          id: "event-3",
          courseId: courseId,
          title: "🏆 Làm bài trắc nghiệm Từ vựng Tuần 35",
          description: "Đề thi trắc nghiệm ngắn ôn tập từ vựng.",
          eventType: "deadline",
          eventDate: new Date(currentYear, currentMonth, 20, 21, 0), // 20th of current month at 9:00 PM
        },
        {
          id: "event-4",
          courseId: courseId,
          title: "🎉 Lễ hội Halloween School Festival",
          description: "Ngày hội hóa trang của trường, bé được nghỉ học offline trên lớp.",
          eventType: "holiday",
          eventDate: new Date(currentYear, currentMonth, 28, 8, 0), // 28th of current month at 8:00 AM
        }
      ]);
    }
  } catch (err) {
    console.error("Error in ensureSampleEvents:", err);
  }
}

export async function getCalendarEvents() {
  await ensureSampleEvents();
  
  return await db.query.calendarEvents.findMany({
    orderBy: (events, { asc }) => [asc(events.eventDate)],
  });
}
