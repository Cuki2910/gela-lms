"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Award, Star } from "lucide-react";
import { saveQuizResponses, submitQuizAttempt } from "../actions";
import QuizNavigation from "./quiz-navigation";
import QuestionRenderer from "./question-renderer";
import QuizTimer from "./quiz-timer";

interface Option { id: string; text: string; }
interface Question { id: string; type: string; text: string; points: number; options: Option[]; }
interface Quiz { id: string; title: string; timeLimit: number | null; navigationMode: 'free' | 'sequential'; questions: Question[]; }
interface ResponseValue { selectedOptionIds?: string[]; textResponse?: string; }
interface QuizAttemptViewProps {
  quiz: Quiz;
  attemptId: string;
  startedAt: Date;
  initialResponses: Record<string, ResponseValue>;
  locale: string;
}

type SyncStatus = "saved" | "saving" | "offline" | "restored";

export default function QuizAttemptView({ quiz, attemptId, startedAt, initialResponses, locale }: QuizAttemptViewProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [responses, setResponses] = useState(initialResponses);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("saved");
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ score: number; pointsEarned: number; maxScore: number; receiptId: string } | null>(null);
  const draftKey = `gela-quiz-attempt:${attemptId}`;
  const copy = locale === "en-US"
    ? {
        submitError: "Unable to submit the quiz. Please try again.", submitted: "Quiz submitted!", score: "Your score", pointsEarned: "Points earned", excellent: "Excellent work! You earned three gold stars!", good: "Great work! You earned two gold stars. Keep going!", retry: "You earned one gold star. Review the lesson and try again!", home: "Back to home", inProgress: "You are taking this quiz", saving: "Saving your answers...", saved: "Your answers are saved automatically", offline: "Saved on this device. It will sync when the connection returns.", restored: "Restored unsynced answers from this device.", submit: "Submit quiz",
      }
    : {
        submitError: "Không thể nộp bài. Vui lòng thử lại.", submitted: "Nộp bài thành công!", score: "Điểm số của bạn", pointsEarned: "Số điểm đạt được", excellent: "Tuyệt vời! Bạn đạt 3 sao vàng!", good: "Rất tốt! Bạn đạt 2 sao vàng, tiếp tục phát huy nhé!", retry: "Bạn có 1 sao vàng. Hãy ôn tập lại bài học và thử sức lần nữa nhé!", home: "Quay lại trang chủ", inProgress: "Bạn đang thực hiện bài kiểm tra", saving: "Đang tự động lưu bài làm...", saved: "Bài làm đã được tự động lưu", offline: "Bài làm đã lưu trên thiết bị. Sẽ đồng bộ khi có mạng.", restored: "Đã khôi phục bài chưa đồng bộ trên thiết bị.", submit: "Nộp bài thi",
      };
  const totalQuestions = quiz.questions.length;
  const currentQuestion = quiz.questions[currentIdx];
  const questionIds = quiz.questions.map((question) => question.id);

  useEffect(() => {
    const restoreDraft = window.setTimeout(() => {
      try {
        const draft = JSON.parse(window.localStorage.getItem(draftKey) ?? "null") as { responses?: Record<string, ResponseValue> } | null;
        if (draft?.responses && Object.keys(draft.responses).length > 0) {
          setResponses((current) => ({ ...current, ...draft.responses }));
          setSyncStatus("restored");
        }
      } catch {
        window.localStorage.removeItem(draftKey);
      }
    }, 0);
    return () => window.clearTimeout(restoreDraft);
  }, [draftKey]);

  const persistDraft = (nextResponses: Record<string, ResponseValue>) => {
    try {
      window.localStorage.setItem(draftKey, JSON.stringify({ responses: nextResponses }));
    } catch {
      setSyncStatus("offline");
    }
  };

  const handleAnswerChange = (questionId: string, value: ResponseValue) => {
    setResponses((current) => {
      const next = { ...current, [questionId]: value };
      persistDraft(next);
      return next;
    });
    setSyncStatus("saving");
    startTransition(async () => {
      const saved = await saveQuizResponses(attemptId, [{ questionId, selectedOptionIds: value.selectedOptionIds, textResponse: value.textResponse }]);
      setSyncStatus(saved.success ? "saved" : "offline");
    });
  };

  const handleSubmit = () => {
    startTransition(async () => {
      const payload = Object.entries(responses).map(([questionId, value]) => ({ questionId, selectedOptionIds: value.selectedOptionIds, textResponse: value.textResponse }));
      const saved = await saveQuizResponses(attemptId, payload);
      if (!saved.success) {
        setSyncStatus("offline");
        alert(saved.error || copy.submitError);
        return;
      }
      const response = await submitQuizAttempt(attemptId);
      if (response.success && response.score !== undefined) {
        window.localStorage.removeItem(draftKey);
        setResult({ score: response.score, pointsEarned: response.pointsEarned ?? 0, maxScore: response.maxScore ?? 0, receiptId: response.receiptId ?? attemptId });
      } else {
        alert(response.error || copy.submitError);
      }
    });
  };

  const answeredMap = Object.fromEntries(Object.entries(responses).map(([questionId, value]) => [questionId, Boolean(value.selectedOptionIds?.length || value.textResponse?.trim())]));
  const syncMessage = syncStatus === "saving" ? copy.saving : syncStatus === "offline" ? copy.offline : syncStatus === "restored" ? copy.restored : copy.saved;

  if (result) {
    const stars = result.score >= 80 ? 3 : result.score >= 50 ? 2 : 1;
    return (
      <div className="max-w-xl mx-auto bg-white rounded-[35px] border border-gray-100 p-8 text-center shadow-lg space-y-6">
        <div className="flex justify-center"><div className="w-28 h-28 bg-gela-gold/10 rounded-full flex items-center justify-center border-4 border-gela-gold shadow-md"><Award className="w-14 h-14 text-gela-gold fill-gela-gold/20 animate-bounce" /></div></div>
        <div className="space-y-2"><h2 className="text-3xl font-extrabold text-gray-800">{copy.submitted}</h2><p className="text-sm text-gray-500 font-semibold uppercase tracking-wider">{quiz.title}</p></div>
        <div className="flex justify-center gap-2 pt-2">{[1, 2, 3].map((star) => <Star key={star} className={`w-10 h-10 ${star <= stars ? "text-gela-gold fill-gela-gold" : "text-gray-200"}`} />)}</div>
        <div className="bg-gray-50 rounded-2xl p-6 grid grid-cols-2 gap-4"><div className="text-center border-r border-gray-100"><span className="text-[10px] font-bold text-gray-400 block uppercase">{copy.score}</span><span className="text-2xl font-extrabold text-gela-green">{result.score.toFixed(0)}%</span></div><div className="text-center"><span className="text-[10px] font-bold text-gray-400 block uppercase">{copy.pointsEarned}</span><span className="text-2xl font-extrabold text-gela-green">{result.pointsEarned} / {result.maxScore}</span></div></div>
        <div className="p-4 rounded-xl text-sm font-semibold bg-green-50 text-green-700">{stars === 3 ? copy.excellent : stars === 2 ? copy.good : copy.retry}<p className="mt-2 font-mono text-xs">{locale === "en-US" ? "Receipt" : "Mã biên nhận"}: {result.receiptId}</p></div>
        <Link href="/" className="w-full h-14 bg-gela-green hover:bg-gela-green-dark text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-md transition-colors">{copy.home} <ArrowRight className="w-5 h-5" /></Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"><div><h2 className="text-2xl font-extrabold text-gray-800 leading-none">{quiz.title}</h2><span className="text-xs font-semibold text-gray-400 mt-1 block">{copy.inProgress}</span></div>{quiz.timeLimit ? <QuizTimer timeLimit={quiz.timeLimit} startedAt={startedAt} onTimeout={handleSubmit} locale={locale} /> : null}</div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start"><div className="lg:col-span-2 space-y-4"><QuestionRenderer question={currentQuestion} index={currentIdx} value={responses[currentQuestion.id] || {}} onChange={(value) => handleAnswerChange(currentQuestion.id, value)} locale={locale} /><div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center px-4"><span className="text-xs text-gray-400 font-medium">{isPending ? copy.saving : syncMessage}</span>{currentIdx === totalQuestions - 1 && <button onClick={handleSubmit} disabled={isPending} className="bg-red-500 hover:bg-red-600 text-white font-extrabold text-sm px-8 py-3.5 rounded-2xl shadow-md transition-colors disabled:opacity-50">{copy.submit}</button>}</div></div><QuizNavigation totalQuestions={totalQuestions} currentIdx={currentIdx} answeredMap={answeredMap} questionIds={questionIds} onSelect={setCurrentIdx} navigationMode={quiz.navigationMode} locale={locale} /></div>
    </div>
  );
}
