import React from "react";
import { redirect } from "next/navigation";
import { getQuizDetails, getSubmittedQuizReview } from "@/features/quizzes/queries";
import { requireUser } from "@/server/auth/session";
import { Award, Clock, BookOpen, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import StartQuizButton from "./start-button";

function formatDuration(startedAt: Date, finishedAt: Date | null) {
  if (!finishedAt) return "Chưa rõ";
  const seconds = Math.max(0, Math.round((finishedAt.getTime() - startedAt.getTime()) / 1000));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes > 0 ? `${minutes} phút ${rest} giây` : `${rest} giây`;
}

export default async function QuizDetailPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = await params;
  const user = await requireUser();

  const review = await getSubmittedQuizReview(quizId, user.id);
  if (review) {
    const { quiz, attempt, submittedCount, questions } = review;
    const score = attempt.score ?? 0;
    const passed = score >= (quiz.passingGrade ?? 50);

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-[35px] border border-gray-100 bg-white p-6 shadow-md md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className={`grid h-16 w-16 place-items-center rounded-full ${passed ? "bg-[#e8f5e1] text-[#72bf44]" : "bg-amber-50 text-amber-500"}`}>
                <Award className="h-8 w-8" />
              </div>
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-gray-400">Kết quả quiz</span>
                <h1 className="mt-1 text-2xl font-black leading-tight text-gray-900 md:text-3xl">{quiz.title}</h1>
              </div>
            </div>
            <div className="rounded-3xl bg-gray-50 px-6 py-4 text-center">
              <span className="block text-xs font-black uppercase text-gray-400">Điểm</span>
              <span className="text-4xl font-black text-[#72bf44]">{score.toFixed(0)}%</span>
            </div>
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
              <span className="text-xs font-black uppercase text-gray-400">Số lần đã làm</span>
              <p className="mt-1 text-lg font-black text-gray-800">
                {submittedCount}{quiz.maxAttempts ? ` / ${quiz.maxAttempts}` : ""}
              </p>
            </div>
            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
              <span className="text-xs font-black uppercase text-gray-400">Thời gian làm</span>
              <p className="mt-1 text-lg font-black text-gray-800">{formatDuration(attempt.startedAt, attempt.finishedAt)}</p>
            </div>
            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
              <span className="text-xs font-black uppercase text-gray-400">Điểm câu hỏi</span>
              <p className="mt-1 text-lg font-black text-gray-800">
                {attempt.pointsEarned ?? 0} / {attempt.maxScore ?? 0}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[35px] border border-gray-100 bg-white p-6 shadow-md md:p-8">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-xl font-black text-gray-900">Đáp án</h2>
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-black text-gray-500">
              Lần {attempt.attemptNumber}
            </span>
          </div>

          <div className="space-y-4">
            {questions.map((question, index) => (
              <div key={question.id} className="rounded-3xl border border-gray-100 bg-gray-50 p-5">
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${question.isCorrect ? "bg-[#e8f5e1] text-[#72bf44]" : "bg-rose-50 text-rose-500"}`}>
                    {question.isCorrect ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-black text-gray-900">
                      {index + 1}. {question.text}
                    </p>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl bg-white p-3">
                        <span className="text-xs font-black uppercase text-gray-400">Con chọn</span>
                        <p className="mt-1 font-bold text-gray-800">{question.selectedAnswer}</p>
                      </div>
                      <div className="rounded-2xl bg-white p-3">
                        <span className="text-xs font-black uppercase text-gray-400">Đáp án đúng</span>
                        <p className="mt-1 font-bold text-[#5ea338]">{question.correctAnswer}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm font-bold text-gray-500">
                      Điểm: {question.pointsEarned} / {question.points}
                    </p>
                    {question.explanation ? (
                      <p className="mt-2 rounded-2xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">
                        {question.explanation}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6">
            {!quiz.maxAttempts || submittedCount < quiz.maxAttempts ? (
              <StartQuizButton quizId={quizId} label="Làm lại quiz" />
            ) : (
              <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 text-center text-sm font-black text-gray-500">
                Đã hết lượt làm quiz
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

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
