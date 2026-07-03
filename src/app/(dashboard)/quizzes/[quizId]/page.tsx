"use client";

import React, { useTransition } from "react";
import { useRouter } from "next/navigation";
import { startQuizAttempt } from "@/features/quizzes/actions";
import { Award, Clock, ArrowRight, BookOpen, AlertTriangle } from "lucide-react";

export default function QuizDetailPage({
  params,
}: {
  params: { quizId: string };
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const quizId = params.quizId;
  const quizTitle = "English Vocabulary Quiz — Lesson 2 🏆";
  const quizDescription = "Bé hãy trả lời các câu hỏi trắc nghiệm dưới đây để ôn tập từ vựng Tuần 34 nhé!";

  const handleStart = () => {
    startTransition(async () => {
      const res = await startQuizAttempt(quizId);
      if (res.success && res.attemptId) {
        router.push(`/quizzes/${quizId}/attempt`);
      } else {
        alert(res.error || "Không thể bắt đầu làm bài");
      }
    });
  };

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
            {quizTitle}
          </h1>
        </div>
        <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
          {quizDescription}
        </p>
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
              <span className="text-sm font-extrabold text-gray-700">10 phút (600 giây)</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-[#72bf44]" />
            <div>
              <span className="text-[10px] font-bold text-gray-400 block leading-none">Số câu hỏi</span>
              <span className="text-sm font-extrabold text-gray-700">3 câu hỏi</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-[#72bf44]" />
            <div>
              <span className="text-[10px] font-bold text-gray-400 block leading-none">Điểm đạt</span>
              <span className="text-sm font-extrabold text-gray-700">Tối thiểu 50%</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-[#72bf44]" />
            <div>
              <span className="text-[10px] font-bold text-gray-400 block leading-none">Số lượt làm</span>
              <span className="text-sm font-extrabold text-gray-700">Tối đa 2 lần</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tips */}
      <div className="text-xs text-gray-400 bg-amber-50/50 border border-amber-100 p-4 rounded-2xl flex items-start gap-2.5">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <p className="leading-normal font-medium text-amber-800">
          Lưu ý: Khi bé nhấn nút "Bắt đầu làm bài", đồng hồ đếm ngược sẽ bắt đầu chạy ngay lập tức. Bé không được tải lại trang hoặc đóng trình duyệt trong khi làm bài nhé!
        </p>
      </div>

      {/* Action */}
      <div className="pt-2">
        <button
          onClick={handleStart}
          disabled={isPending}
          className="w-full h-14 bg-[#72bf44] hover:bg-[#5ea338] text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isPending ? "Đang tải đề thi..." : "Bắt đầu làm bài! 🚀"}
        </button>
      </div>
    </div>
  );
}
