import React from "react";
import { redirect } from "next/navigation";
import { getQuizDetails } from "@/features/quizzes/queries";
import { Award, Clock, BookOpen, AlertTriangle } from "lucide-react";
import StartQuizButton from "./start-button";

export default async function QuizDetailPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = await params;

  const quiz = await getQuizDetails(quizId);
  if (!quiz) redirect("/courses");

  const timeMinutes = quiz.timeLimit ? Math.floor(quiz.timeLimit / 60) : null;

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-[35px] border border-gray-100 p-8 md:p-12 shadow-md space-y-8 mt-6">
      {/* Quiz Banner Header */}
      <div className="text-center space-y-4">
        <div className="inline-flex p-4 bg-[#e8f5e1] text-[#72bf44] rounded-full shadow-inner animate-pulse">
          <Award className="w-12 h-12" />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest block">
            Bài kiểm tra trắc nghiệm
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 leading-tight">
            {quiz.title}
          </h1>
        </div>
        {quiz.description && (
          <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
            {quiz.description}
          </p>
        )}
      </div>

      {/* Rules list */}
      <div className="bg-gray-50/50 rounded-3xl p-6 border border-gray-100 space-y-4">
        <h3 className="font-extrabold text-gray-700 text-sm">
          Quy tắc làm bài cho bé:
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-[#72bf44]" />
            <div>
              <span className="text-[10px] font-bold text-gray-400 block leading-none">Thời gian</span>
              <span className="text-sm font-extrabold text-gray-700">
                {timeMinutes ? `${timeMinutes} phút (${quiz.timeLimit} giây)` : "Không giới hạn"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-[#72bf44]" />
            <div>
              <span className="text-[10px] font-bold text-gray-400 block leading-none">Số câu hỏi</span>
              <span className="text-sm font-extrabold text-gray-700">{quiz.questions.length} câu hỏi</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-[#72bf44]" />
            <div>
              <span className="text-[10px] font-bold text-gray-400 block leading-none">Điểm đạt</span>
              <span className="text-sm font-extrabold text-gray-700">Tối thiểu {quiz.passingGrade ?? 50}%</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-[#72bf44]" />
            <div>
              <span className="text-[10px] font-bold text-gray-400 block leading-none">Số lượt làm</span>
              <span className="text-sm font-extrabold text-gray-700">
                {quiz.maxAttempts ? `Tối đa ${quiz.maxAttempts} lần` : "Không giới hạn"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tips */}
      <div className="text-xs text-gray-400 bg-amber-50/50 border border-amber-100 p-4 rounded-2xl flex items-start gap-2.5">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <p className="leading-normal font-medium text-amber-800">
          Lưu ý: Khi bé nhấn nút &quot;Bắt đầu làm bài&quot;, đồng hồ đếm ngược sẽ bắt đầu chạy ngay lập tức. Bé không được tải lại trang hoặc đóng trình duyệt trong khi làm bài nhé!
        </p>
      </div>

      {/* Action */}
      <StartQuizButton quizId={quizId} />
    </div>
  );
}
