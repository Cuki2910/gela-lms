import React from "react";
import { getParentStudents, getStudentReportCard } from "@/features/parent/queries";
import ParentDashboard from "@/features/parent/components/parent-dashboard";
import { requireUser } from "@/server/auth/session";

export default async function ParentPage() {
  const user = await requireUser();
  const students = await getParentStudents(user.id);
  const isEnglish = user.locale.startsWith('en');

  if (students.length === 0) {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-[30px] border border-gray-100 bg-white p-8 text-center shadow-md">
        <h2 className="text-xl font-bold text-gray-800">{isEnglish ? 'No linked students' : 'Ch\u01b0a li\u00ean k\u1ebft h\u1ecd\u0063 sinh'}</h2>
        <p className="text-sm text-gray-500">{isEnglish ? 'Contact GELA support to activate the parent account.' : 'Ph\u1ee5 huynh ch\u01b0a c\u00f3 t\u00e0i kho\u1ea3n h\u1ecd\u0063 sinh n\u00e0o \u0111\u01b0\u1ee3c li\u00ean k\u1ebft. Vui l\u00f2ng li\u00ean h\u1ec7 h\u1ed7 tr\u1ee3 c\u1ee7a GELA \u0111\u1ec3 k\u00edch ho\u1ea1t.'}</p>
      </div>
    );
  }

  const reportCards = Object.fromEntries((await Promise.all(students.map(async (student) => [student.id, await getStudentReportCard(user.id, student.id)] as const))).flatMap(([studentId, reportCard]) => reportCard ? [[studentId, {
    studentId: reportCard.studentId,
    progress: reportCard.progress,
    grades: reportCard.grades.map((grade) => ({
      courseId: grade.courseId,
      courseTitle: grade.courseTitle,
      finalPercentage: grade.finalPercentage,
      letterGrade: grade.letterGrade,
      stars: grade.stars,
      performanceMessage: grade.performanceMessage,
      themeColor: grade.themeColor,
      items: grade.items.map((item) => ({ id: item.id, name: item.name, type: item.type, score: item.score, maxScore: item.maxScore, percentage: item.percentage, feedback: item.feedback })),
    })),
    attendance: reportCard.attendance,
    attendanceHistory: reportCard.attendanceHistory,
    upcomingEvents: reportCard.upcomingEvents.map((event) => ({ id: event.id, title: event.title, eventType: event.eventType, eventDate: event.eventDate })),
  }]] : []));
  if (Object.keys(reportCards).length === 0) return null;

  return <ParentDashboard students={students} locale={user.locale} timezone={user.timezone} reportCards={reportCards} />;
}