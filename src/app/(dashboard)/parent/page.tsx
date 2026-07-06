import React from "react";
import { getParentStudents, getStudentReportCard } from "@/features/parent/queries";
import ParentDashboard from "@/features/parent/components/parent-dashboard";
import { requireUser } from "@/server/auth/session";

export default async function ParentPage() {
  const user = await requireUser();
  const students = await getParentStudents(user.id);

  if (students.length === 0) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-[30px] border border-gray-100 p-8 text-center shadow-md space-y-4">
        <h2 className="text-xl font-bold text-gray-800">Chưa liên kết học sinh</h2>
        <p className="text-sm text-gray-500">
          Phụ huynh chưa có tài khoản học sinh nào được liên kết. Vui lòng liên hệ hỗ trợ của GELA để kích hoạt.
        </p>
      </div>
    );
  }

  // Fetch report card of the first linked student (Khang Nguyễn Phúc)
  const reportCard = await getStudentReportCard(user.id, students[0].id);
  if (!reportCard) {
    return null;
  }

  return (
    <ParentDashboard
      students={students}
      reportCard={{
        studentId: reportCard.studentId,
        progress: reportCard.progress,
        grades: reportCard.grades.map((g) => ({
          courseId: g.courseId,
          courseTitle: g.courseTitle,
          finalPercentage: g.finalPercentage,
          letterGrade: g.letterGrade,
          stars: g.stars,
          performanceMessage: g.performanceMessage,
          themeColor: g.themeColor,
          items: g.items.map((item) => ({
            id: item.id,
            name: item.name,
            type: item.type,
            score: item.score,
            maxScore: item.maxScore,
            percentage: item.percentage,
            feedback: item.feedback,
          })),
        })),
        upcomingEvents: reportCard.upcomingEvents.map((evt) => ({
          id: evt.id,
          title: evt.title,
          eventType: evt.eventType,
          eventDate: evt.eventDate,
        })),
      }}
    />
  );
}
