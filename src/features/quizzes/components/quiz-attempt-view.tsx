"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveQuizResponses, submitQuizAttempt } from "../actions";
import QuizTimer from "./quiz-timer";
import QuizNavigation from "./quiz-navigation";
import QuestionRenderer from "./question-renderer";
import { Star, Award, CheckCircle, AlertTriangle, ArrowRight } from "lucide-react";

interface Option {
  id: string;
  text: string;
}

interface Question {
  id: string;
  type: string;
  text: string;
  points: number;
  options: Option[];
}

interface Quiz {
  id: string;
  title: string;
  timeLimit: number;
  questions: Question[];
}

interface QuizAttemptViewProps {
  quiz: Quiz;
  attemptId: string;
  startedAt: Date;
  initialResponses: Record<string, { selectedOptionIds?: string[]; textResponse?: string }>;
}

export default function QuizAttemptView({
  quiz,
  attemptId,
  startedAt,
  initialResponses,
}: QuizAttemptViewProps) {
  const router = useRouter();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [responses, setResponses] = useState(initialResponses);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{
    score: number;
    pointsEarned: number;
    maxScore: number;
    passed: boolean;
  } | null>(null);

  const totalQuestions = quiz.questions.length;
  const currentQuestion = quiz.questions[currentIdx];
  const questionIds = quiz.questions.map((q) => q.id);

  // Auto-save response whenever answer changes for the current question
  const handleAnswerChange = (
    qId: string,
    val: { selectedOptionIds?: string[]; textResponse?: string }
  ) => {
    const updated = { ...responses, [qId]: val };
    setResponses(updated);

    // Trigger async save background action
    startTransition(async () => {
      await saveQuizResponses(attemptId, [
        {
          questionId: qId,
          selectedOptionIds: val.selectedOptionIds,
          textResponse: val.textResponse,
        },
      ]);
    });
  };

  const handleTimeout = () => {
    handleSubmit();
  };

  const handleSubmit = async () => {
    startTransition(async () => {
      // First save all responses one final time
      const payload = Object.entries(responses).map(([qId, val]) => ({
        questionId: qId,
        selectedOptionIds: val.selectedOptionIds,
        textResponse: val.textResponse,
      }));
      await saveQuizResponses(attemptId, payload);

      // Submit attempt
      const res = await submitQuizAttempt(attemptId);
      if (res.success && res.score !== undefined) {
        setResult({
          score: res.score,
          pointsEarned: res.pointsEarned || 0,
          maxScore: res.maxScore || 0,
          passed: res.passed || false,
        });
      } else {
        alert(res.error || "Lỗi khi nộp bài");
      }
    });
  };

  // Maps question to boolean if answered
  const answeredMap = Object.entries(responses).reduce((acc, [qId, val]) => {
    const hasMCQ = val.selectedOptionIds && val.selectedOptionIds.length > 0;
    const hasText = val.textResponse && val.textResponse.trim() !== "";
    acc[qId] = !!(hasMCQ || hasText);
    return acc;
  }, {} as Record<string, boolean>);

  // Render Result Screen
  if (result) {
    const stars = result.score >= 80 ? 3 : result.score >= 50 ? 2 : 1;
    
    return (
      <div className="max-w-xl mx-auto bg-white rounded-[35px] border border-gray-100 p-8 text-center shadow-lg space-y-6">
        {/* Animated Trophy badge */}
        <div className="flex justify-center">
          <div className="w-28 h-28 bg-[#ffd101]/10 rounded-full flex items-center justify-center border-4 border-[#ffd101] shadow-md">
            <Award className="w-14 h-14 text-[#ffd101] fill-[#ffd101]/20 animate-bounce" />
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-3xl font-extrabold text-gray-800">
            Nộp bài thành công! 🎉
          </h2>
          <p className="text-sm text-gray-500 font-semibold uppercase tracking-wider">
            {quiz.title}
          </p>
        </div>

        {/* Dynamic Stars */}
        <div className="flex justify-center gap-2 pt-2">
          {[1, 2, 3].map((star) => (
            <Star 
              key={star} 
              className={`w-10 h-10 ${
                star <= stars 
                  ? "text-[#ffd101] fill-[#ffd101]" 
                  : "text-gray-200"
              }`} 
            />
          ))}
        </div>

        <div className="bg-gray-50 rounded-2xl p-6 grid grid-cols-2 gap-4">
          <div className="text-center border-r border-gray-100">
            <span className="text-[10px] font-bold text-gray-400 block uppercase">
              Điểm số của bé
            </span>
            <span className="text-2xl font-extrabold text-[#72bf44]">
              {result.score.toFixed(0)}%
            </span>
          </div>
          <div className="text-center">
            <span className="text-[10px] font-bold text-gray-400 block uppercase">
              Số điểm đạt được
            </span>
            <span className="text-2xl font-extrabold text-[#72bf44]">
              {result.pointsEarned} / {result.maxScore}
            </span>
          </div>
        </div>

        {/* Message for Kid */}
        <div className="p-4 rounded-xl text-sm font-semibold bg-green-50 text-green-700">
          {stars === 3 && "Tuyệt vời! Bé học rất giỏi, đạt 3 sao vàng! 🏆🌟"}
          {stars === 2 && "Rất tốt! Bé đạt 2 sao vàng, tiếp tục phát huy nhé! 👍"}
          {stars === 1 && "Bé có 1 sao vàng. Hãy ôn tập lại bài học và thử sức lần nữa nhé! 💪"}
        </div>

        <div className="pt-4">
          <a
            href="/"
            className="w-full h-14 bg-[#72bf44] hover:bg-[#5ea338] text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-md transition-colors"
          >
            Quay lại trang chủ <ArrowRight className="w-5 h-5" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Quiz Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-800 leading-none">
            {quiz.title}
          </h2>
          <span className="text-xs font-semibold text-gray-400 mt-1 block">
            Khang đang thực hiện làm bài kiểm tra
          </span>
        </div>
        
        {/* Timer */}
        <QuizTimer 
          timeLimit={quiz.timeLimit} 
          startedAt={startedAt} 
          onTimeout={handleTimeout} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Question Panel */}
        <div className="lg:col-span-2 space-y-4">
          <QuestionRenderer
            question={currentQuestion}
            index={currentIdx}
            value={responses[currentQuestion.id] || {}}
            onChange={(val) => handleAnswerChange(currentQuestion.id, val)}
          />

          {/* Autosaving Indicator */}
          <div className="flex justify-between items-center px-4">
            <span className="text-xs text-gray-400 font-medium">
              {isPending ? "Đang tự động lưu bài làm..." : "Bài làm đã được tự động lưu"}
            </span>
            {currentIdx === totalQuestions - 1 && (
              <button
                onClick={handleSubmit}
                disabled={isPending}
                className="bg-red-500 hover:bg-red-600 text-white font-extrabold text-sm px-8 py-3.5 rounded-2xl shadow-md transition-colors"
              >
                Nộp bài thi 🚀
              </button>
            )}
          </div>
        </div>

        {/* Sidebar Nav Grid */}
        <div className="space-y-6">
          <QuizNavigation
            totalQuestions={totalQuestions}
            currentIdx={currentIdx}
            answeredMap={answeredMap}
            questionIds={questionIds}
            onSelect={(index) => setCurrentIdx(index)}
          />
        </div>
      </div>
    </div>
  );
}
