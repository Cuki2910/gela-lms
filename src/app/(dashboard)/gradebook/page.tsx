import React from "react";
import Link from "next/link";
import { getStudentGradesSummary } from "@/features/gradebook/queries";
import GradeSummaryCard from "@/features/gradebook/components/grade-summary-card";
import { Award, FileCheck2, Star } from "lucide-react";
import { requireUser } from "@/server/auth/session";
import { getTeacherDashboard } from "@/features/dashboard/role-queries";

export default async function GradebookPage() {
  const user = await requireUser();
  const isEnglish = user.locale === 'en-US';
  const copy = isEnglish ? { teacherTitle: 'Grading', teacherIntro: 'Submissions waiting for teacher review.', student: 'Student', pending: 'Pending grading', noPending: 'No submissions waiting for grading.', title: 'My grades', intro: 'Review your scores, stars, and teacher feedback.', emptyTitle: 'No learning results', emptyBody: 'Complete quizzes or submit assignments to start earning stars and grades.' } : { teacherTitle: 'Chấm bài', teacherIntro: 'Danh sách bài nộp đang chờ giáo viên xử lý.', student: 'Học sinh', pending: 'Chờ chấm', noPending: 'Không có bài nộp chờ chấm.', title: 'Sổ điểm của bé', intro: 'Xem điểm số, số sao vàng và lời nhận xét của giáo viên.', emptyTitle: 'Chưa có kết quả học tập', emptyBody: 'Hoàn thành kiểm tra hoặc nộp bài tập để bắt đầu tích lũy sao và nhận điểm số.' };

  if (user.roleId === "teacher") {
    const dashboard = await getTeacherDashboard(user.id);

    return (
      <div className="mx-auto max-w-5xl space-y-8">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-extrabold text-gray-800">
            <FileCheck2 className="h-8 w-8 text-gela-green" />
            {copy.teacherTitle}
          </h1>
          <p className="mt-1 text-sm font-semibold text-gray-500">{copy.teacherIntro}
          </p>
        </div>

        <div className="rounded-[2rem] border border-white/70 bg-white p-6 shadow-xl shadow-emerald-950/5">
          <div className="space-y-3">
            {dashboard.pendingSubmissions.map((submission) => (
              <div key={submission.id} className="flex flex-col justify-between gap-3 rounded-2xl bg-slate-50 p-4 md:flex-row md:items-center">
                <div>
                  <p className="font-black text-slate-900">{submission.activityTitle}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-500">
                    {submission.studentName ?? copy.student} · {submission.courseTitle}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-700">{copy.pending}</span>
                  <Link href={`/assignments/${submission.assignmentId}`} className="rounded-xl bg-gela-green px-3 py-2 text-xs font-black text-white transition hover:bg-gela-green-dark">
                    {isEnglish ? "Grade" : "Ch\u1ea5m \u0111i\u1ec3m"}
                  </Link>
                </div>
              </div>
            ))}
            {dashboard.pendingSubmissions.length === 0 ? (
              <div className="py-10 text-center">
                <FileCheck2 className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-bold text-slate-500">{copy.noPending}</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const summaries = await getStudentGradesSummary(user.id);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-800 flex items-center gap-2">
            <Award className="text-gela-green w-8 h-8" />
            {copy.title}
          </h1>
          <p className="text-sm text-gray-500 mt-1">{copy.intro}
          </p>
        </div>
      </div>

      {summaries.length > 0 ? (
        <GradeSummaryCard summaries={summaries} locale={user.locale} />
      ) : (
        <div className="bg-white rounded-[30px] border border-gray-100 p-12 text-center shadow-sm max-w-lg mx-auto space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-400">
              <Star className="w-8 h-8" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-gray-800">{copy.emptyTitle}</h3>
          <p className="text-sm text-gray-500">{copy.emptyBody}
          </p>
        </div>
      )}
    </div>
  );
}
