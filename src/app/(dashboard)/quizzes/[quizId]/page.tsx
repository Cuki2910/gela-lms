import React from "react";
import { redirect } from "next/navigation";
import { getQuizDetails, getQuizManualGradingQueue, getSubmittedQuizReview } from "@/features/quizzes/queries";
import { requireUser } from "@/server/auth/session";
import { getEnrollment } from '@/features/courses/queries';
import { getCourseIdForActivity } from '@/features/courses/access';
import { gradeQuizEssayResponse, saveQuizOverrideAction, setQuizSettingsAction } from '@/features/quizzes/actions';
import { toDateTimeLocal } from '@/lib/date-time';

import { requireActivityAccess } from '@/features/courses/access';
import { Award, Clock, BookOpen, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import StartQuizButton from "./start-button";

function formatDuration(startedAt: Date, finishedAt: Date | null, locale: string) {
  if (!finishedAt) return locale.startsWith("en") ? "Unknown" : "Chưa rõ";
  const seconds = Math.max(0, Math.round((finishedAt.getTime() - startedAt.getTime()) / 1000));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return locale.startsWith("en") ? (minutes > 0 ? `${minutes} min ${rest} sec` : `${rest} sec`) : (minutes > 0 ? `${minutes} phút ${rest} giây` : `${rest} giây`);
}

export default async function QuizDetailPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = await params;
  const user = await requireUser();
  const isEnglish = user.locale === 'en-US';
  const copy = isEnglish ? { submitted: 'Your quiz was submitted. Results will appear after your teacher releases grades.', result: 'Quiz result', score: 'Score', attempts: 'Attempts', duration: 'Duration', questionScore: 'Question score', answers: 'Answers', attempt: 'Attempt', deadline: 'Quiz deadline', saveDeadline: 'Save deadline', rules: 'Quiz rules', time: 'Time', questions: 'Questions', passing: 'Passing score', maxAttempts: 'Attempts allowed', unlimited: 'Unlimited', minutes: 'minutes', seconds: 'seconds', question: 'questions', minimum: 'Minimum', maximum: 'Maximum', start: 'Start quiz', retry: 'Retry quiz', loading: 'Loading quiz...', startFailed: 'Unable to start the quiz.', note: 'Note: the timer starts immediately when you begin. Do not reload or close the browser while taking the quiz.', overrideTitle: 'Individual or group override', target: 'Target', studentId: 'Student ID', groupId: 'Group ID', targetId: 'Target ID', closeDate: 'Close date', timeLimitSeconds: 'Time limit seconds', overrideAttempts: 'Attempts', saveOverride: 'Save override', essayQueue: 'Essay grading queue', noResponse: 'No response', points: 'Points', saveGrade: 'Save grade' } : { submitted: 'Bài quiz đã được nộp. Kết quả sẽ hiển thị sau khi giáo viên công bố điểm.', result: 'Kết quả quiz', score: 'Điểm', attempts: 'Số lần đã làm', duration: 'Thời gian làm', questionScore: 'Điểm câu hỏi', answers: 'Đáp án', attempt: 'Lần', deadline: 'Hạn quiz', saveDeadline: 'Lưu hạn', rules: 'Quy tắc làm bài', time: 'Thời gian', questions: 'Số câu hỏi', passing: 'Điểm đạt', maxAttempts: 'Số lượt làm', unlimited: 'Không giới hạn', minutes: 'phút', seconds: 'giây', question: 'câu hỏi', minimum: 'Tối thiểu', maximum: 'Tối đa', start: 'Bắt đầu làm bài', retry: 'Làm lại quiz', loading: 'Đang tải đề thi...', startFailed: 'Không thể bắt đầu làm bài.', note: 'Lưu ý: Khi bắt đầu làm bài, đồng hồ đếm ngược sẽ chạy ngay. Không tải lại trang hoặc đóng trình duyệt trong khi làm bài.', overrideTitle: 'Ngoại lệ cho cá nhân hoặc nhóm', target: 'Đối tượng', studentId: 'Mã học sinh', groupId: 'Mã nhóm', targetId: 'Mã đối tượng', closeDate: 'Hạn đóng', timeLimitSeconds: 'Giới hạn thời gian (giây)', overrideAttempts: 'Số lượt làm', saveOverride: 'Lưu ngoại lệ', essayQueue: 'Hàng chờ chấm tự luận', noResponse: 'Chưa trả lời', points: 'Điểm', saveGrade: 'Lưu điểm' };

  const review = await getSubmittedQuizReview(quizId, user.id);
  if (review) {
    const { quiz, attempt, submittedCount, questions } = review;
    const canShowFeedback = quiz.feedbackVisibility === 'immediately'
      || (quiz.feedbackVisibility === 'after_close' && Boolean(quiz.dueDate && quiz.dueDate <= new Date()))
      || (quiz.feedbackVisibility === 'after_release' && quiz.activity?.gradesReleased);
    if (!canShowFeedback) {
      return (
        <div className='mx-auto max-w-2xl rounded-[35px] border border-gray-100 bg-white p-8 text-center shadow-md'>
          <h1 className='text-2xl font-black text-gray-900'>{quiz.title}</h1>
          <p className='mt-3 text-sm font-semibold text-gray-500'>{copy.submitted}</p>
        </div>
      );
    }
    const score = attempt.score ?? 0;
    const passed = score >= (quiz.passingGrade ?? 50);

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-[35px] border border-gray-100 bg-white p-6 shadow-md md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className={`grid h-16 w-16 place-items-center rounded-full ${passed ? "bg-[#e8f5e1] text-gela-green" : "bg-amber-50 text-amber-500"}`}>
                <Award className="h-8 w-8" />
              </div>
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-gray-400">{copy.result}</span>
                <h1 className="mt-1 text-2xl font-black leading-tight text-gray-900 md:text-3xl">{quiz.title}</h1>
              </div>
            </div>
            <div className="rounded-3xl bg-gray-50 px-6 py-4 text-center">
              <span className="block text-xs font-black uppercase text-gray-400">{copy.score}</span>
              <span className="text-4xl font-black text-gela-green">{score.toFixed(0)}%</span>
            </div>
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
              <span className="text-xs font-black uppercase text-gray-400">{copy.duration}</span>
              <p className="mt-1 text-lg font-black text-gray-800">
                {submittedCount}{quiz.maxAttempts ? ` / ${quiz.maxAttempts}` : ""}
              </p>
            </div>
            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
              <span className="text-xs font-black uppercase text-gray-400">{copy.duration}</span>
              <p className="mt-1 text-lg font-black text-gray-800">{formatDuration(attempt.startedAt, attempt.finishedAt, user.locale)}</p>
            </div>
            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
              <span className="text-xs font-black uppercase text-gray-400">{copy.duration}</span>
              <p className="mt-1 text-lg font-black text-gray-800">
                {attempt.pointsEarned ?? 0} / {attempt.maxScore ?? 0}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[35px] border border-gray-100 bg-white p-6 shadow-md md:p-8">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-xl font-black text-gray-900">{copy.answers}</h2>
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-black text-gray-500">
              Lần {attempt.attemptNumber}
            </span>
          </div>

          <div className="space-y-4">
            {questions.map((question, index) => (
              <div key={question.id} className="rounded-3xl border border-gray-100 bg-gray-50 p-5">
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${question.isCorrect ? "bg-[#e8f5e1] text-gela-green" : "bg-rose-50 text-rose-500"}`}>
                    {question.isCorrect ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-black text-gray-900">
                      {index + 1}. {question.text}
                    </p>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl bg-white p-3">
                        <span className="text-xs font-black uppercase text-gray-400">{copy.duration}</span>
                        <p className="mt-1 font-bold text-gray-800">{question.selectedAnswer}</p>
                      </div>
                      <div className="rounded-2xl bg-white p-3">
                        <span className="text-xs font-black uppercase text-gray-400">{copy.duration}</span>
                        <p className="mt-1 font-bold text-gela-green-dark">{question.correctAnswer}</p>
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
              <StartQuizButton quizId={quizId} label={copy.retry} pendingLabel={copy.loading} />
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
  if (quiz.activity) await requireActivityAccess(user.id, quiz.activity.id);
  const courseId = quiz.activityId ? await getCourseIdForActivity(quiz.activityId) : null;
  const enrollment = courseId ? await getEnrollment(user.id, courseId) : null;
  const canEditDeadline = user.roleId === 'admin' || enrollment?.role === 'teacher';
  const manualGradingQueue = canEditDeadline ? await getQuizManualGradingQueue(quiz.id) : [];

  const timeMinutes = quiz.timeLimit ? Math.floor(quiz.timeLimit / 60) : null;

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-[35px] border border-gray-100 p-8 md:p-12 shadow-md space-y-8 mt-6">
      {/* Quiz Banner Header */}
      <div className="text-center space-y-4">
        <div className="inline-flex p-4 bg-[#e8f5e1] text-gela-green rounded-full shadow-inner animate-pulse">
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
      {canEditDeadline ? <form action={setQuizSettingsAction} className="grid gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2"><input type="hidden" name="quizId" value={quiz.id} /><label className="block text-sm font-black text-slate-700">Open date<input name="openDate" type="datetime-local" defaultValue={quiz.openDate ? toDateTimeLocal(quiz.openDate, user.timezone) : ""} className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm" /></label><label className="block text-sm font-black text-slate-700">{copy.deadline}<input name="dueDate" type="datetime-local" defaultValue={quiz.dueDate ? toDateTimeLocal(quiz.dueDate, user.timezone) : ""} className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm" /></label><label className="block text-sm font-black text-slate-700">Time limit (seconds, 0 = unlimited)<input name="timeLimit" type="number" min="0" max="86400" defaultValue={quiz.timeLimit ?? 0} className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm" /></label><label className="block text-sm font-black text-slate-700">Attempts (0 = unlimited)<input name="maxAttempts" type="number" min="0" max="100" defaultValue={quiz.maxAttempts ?? 0} className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm" /></label><label className="block text-sm font-black text-slate-700">Random questions (0 = all)<input name="randomQuestionCount" type="number" min="0" max="1000" defaultValue={quiz.randomQuestionCount} className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm" /></label><label className="flex items-center gap-2 self-end text-sm font-black text-slate-700"><input name="shuffleOptions" type="checkbox" value="true" defaultChecked={quiz.shuffleOptions} />Shuffle options</label><input type="hidden" name="shuffleOptions" value="false" /><label className="block text-sm font-black text-slate-700">Grading method<select name="gradingMethod" defaultValue={quiz.gradingMethod} className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm"><option value="highest">Highest score</option><option value="latest">Latest attempt</option><option value="average">Average score</option></select></label><label className="block text-sm font-black text-slate-700">Navigation<select name="navigationMode" defaultValue={quiz.navigationMode} className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm"><option value="free">Free</option><option value="sequential">Sequential</option></select></label><label className="block text-sm font-black text-slate-700">Feedback<select name="feedbackVisibility" defaultValue={quiz.feedbackVisibility} className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm"><option value="immediately">Immediately</option><option value="after_close">After close</option><option value="after_release">After grade release</option></select></label><button className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-black text-white sm:col-span-2">Save quiz settings</button></form> : null}
      {canEditDeadline ? <form action={saveQuizOverrideAction} className="grid gap-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-4 sm:grid-cols-2"><input type="hidden" name="quizId" value={quiz.id} /><p className="text-sm font-black text-indigo-950 sm:col-span-2">{copy.overrideTitle}</p><label className="block text-sm font-black text-slate-700">{copy.target}<select name="targetType" className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm"><option value="user">{copy.studentId}</option><option value="group">{copy.groupId}</option></select></label><label className="block text-sm font-black text-slate-700">{copy.targetId}<input name="targetId" required className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm" /></label><label className="block text-sm font-black text-slate-700">{copy.closeDate}<input name="dueDate" type="datetime-local" className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm" /></label><label className="block text-sm font-black text-slate-700">{copy.timeLimitSeconds}<input name="timeLimit" type="number" min="0" max="86400" defaultValue="0" className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm" /></label><label className="block text-sm font-black text-slate-700">{copy.overrideAttempts}<input name="maxAttempts" type="number" min="0" max="100" defaultValue="0" className="mt-2 block w-full rounded-xl border bg-white px-3 py-2 text-sm" /></label><button className="rounded-xl bg-indigo-700 px-3 py-2 text-sm font-black text-white">{copy.saveOverride}</button></form> : null}
      {manualGradingQueue.length > 0 ? <section className="space-y-3 rounded-2xl border border-amber-100 bg-amber-50 p-4"><h2 className="text-sm font-black text-amber-900">{copy.essayQueue}</h2>{manualGradingQueue.map((response) => <form key={response.responseId} action={gradeQuizEssayResponse} className="rounded-xl bg-white p-4 shadow-sm"><input type="hidden" name="responseId" value={response.responseId} /><p className="text-sm font-bold text-slate-800">{response.studentName || response.studentEmail}</p><p className="mt-2 text-sm font-semibold text-slate-600">{response.questionText}</p><p className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{response.textResponse || copy.noResponse}</p><label className="mt-3 flex items-center gap-2 text-sm font-bold text-slate-700">{copy.points} <input name="pointsEarned" type="number" min="0" max={response.questionPoints ?? 1} step="0.01" required className="w-24 rounded-lg border px-2 py-1" /><span>/ {response.questionPoints ?? 1}</span></label><button className="mt-3 rounded-lg bg-gela-green px-3 py-2 text-sm font-black text-white">{copy.saveGrade}</button></form>)}</section> : null}
      <div className="bg-gray-50/50 rounded-3xl p-6 border border-gray-100 space-y-4">
        <h3 className="font-extrabold text-gray-700 text-sm">
          Quy tắc làm bài cho bé:
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-gela-green" />
            <div>
              <span className="text-[10px] font-bold text-gray-400 block leading-none">Thời gian</span>
              <span className="text-sm font-extrabold text-gray-700">
                {timeMinutes ? `${timeMinutes} phút (${quiz.timeLimit} giây)` : "Không giới hạn"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-gela-green" />
            <div>
              <span className="text-[10px] font-bold text-gray-400 block leading-none">Số câu hỏi</span>
              <span className="text-sm font-extrabold text-gray-700">{quiz.questions.length} câu hỏi</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-gela-green" />
            <div>
              <span className="text-[10px] font-bold text-gray-400 block leading-none">Điểm đạt</span>
              <span className="text-sm font-extrabold text-gray-700">Tối thiểu {quiz.passingGrade ?? 50}%</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-gela-green" />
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
      <StartQuizButton quizId={quizId} label={copy.start} pendingLabel={copy.loading} />
    </div>
  );
}
