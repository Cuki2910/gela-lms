import { FileText } from 'lucide-react';

import { gradeSubmissionAction } from '@/features/assignments/actions';
import { formatDateTime } from '@/lib/date-time';

type GradingSubmission = {
  submissionId: string;
  userId: string;
  studentName: string | null;
  studentEmail: string;
  textResponse: string | null;
  status: string;
  submittedAt: Date | null;
  grade: number | null;
  feedback: string | null;
  files: { id: string; originalName: string; fileSize: number }[];
};

type Props = {
  assignmentId: string;
  maxGrade: number;
  submissions: GradingSubmission[];
  locale: string;
  timezone: string;
};

export function AssignmentGradingPanel({ assignmentId, maxGrade, submissions, locale, timezone }: Props) {
  const en = locale.startsWith('en');
  const copy = en
    ? { title: 'Submissions to grade', empty: 'No submissions yet.', notes: 'Notes', attachments: 'Attached files', grade: 'Grade', feedback: 'Feedback', save: 'Save grade', graded: 'Graded', submitted: 'Submitted' }
    : { title: 'Bài nộp cần chấm', empty: 'Chưa có bài nộp nào.', notes: 'Nội dung ghi chú', attachments: 'Tệp đính kèm', grade: 'Điểm', feedback: 'Nhận xét', save: 'Lưu điểm', graded: 'Đã chấm', submitted: 'Đã nộp' };

  return (
    <section className="rounded-[30px] border border-gela-green/20 bg-white p-6 shadow-sm md:p-8">
      <h2 className="text-lg font-black text-slate-800">{copy.title}</h2>
      {!submissions.length ? (
        <p className="mt-4 text-sm font-semibold text-slate-500">{copy.empty}</p>
      ) : (
        <div className="mt-4 space-y-4">
          {submissions.map((submission) => (
            <form
              key={submission.submissionId}
              action={gradeSubmissionAction}
              className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
            >
              <input type="hidden" name="submissionId" value={submission.submissionId} />
              <input type="hidden" name="assignmentId" value={assignmentId} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-black text-slate-800">{submission.studentName || submission.studentEmail}</p>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ${submission.status === 'graded' ? 'bg-[#e8f5e1] text-gela-green-dark' : 'bg-amber-50 text-amber-700'}`}>
                  {submission.status === 'graded' ? copy.graded : copy.submitted}
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-400">
                {submission.submittedAt ? formatDateTime(submission.submittedAt, locale, timezone) : ''}
              </p>

              {submission.textResponse ? (
                <div className="mt-3 space-y-1">
                  <span className="text-xs font-bold uppercase text-slate-400">{copy.notes}</span>
                  <p className="whitespace-pre-wrap rounded-xl border border-slate-100 bg-white p-3 text-sm font-semibold text-slate-700">
                    {submission.textResponse}
                  </p>
                </div>
              ) : null}

              {submission.files.length ? (
                <div className="mt-3 space-y-1">
                  <span className="text-xs font-bold uppercase text-slate-400">{copy.attachments}</span>
                  <div className="space-y-2">
                    {submission.files.map((file) => (
                      <a
                        key={file.id}
                        href={`/api/files/${file.id}`}
                        className="flex items-center gap-2 rounded-xl border border-slate-100 bg-white p-3 text-xs font-bold text-slate-700"
                      >
                        <FileText className="h-4 w-4 text-gela-green" />
                        <span>{file.originalName}</span>
                        <span className="font-semibold text-slate-400">({(file.fileSize / 1024).toFixed(0)} KB)</span>
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="mt-4 grid gap-3 sm:grid-cols-[auto_1fr]">
                <label className="text-sm font-black text-slate-700">
                  {copy.grade}
                  <input
                    name="grade"
                    type="number"
                    min={0}
                    max={maxGrade}
                    step="0.5"
                    required
                    defaultValue={submission.grade ?? undefined}
                    className="mt-1 block w-28 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15"
                  />
                  <span className="ml-1 text-xs font-semibold text-slate-400">/ {maxGrade}</span>
                </label>
                <label className="text-sm font-black text-slate-700">
                  {copy.feedback}
                  <textarea
                    name="feedback"
                    rows={2}
                    defaultValue={submission.feedback ?? ''}
                    className="mt-1 block w-full resize-none rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15"
                  />
                </label>
              </div>
              <button className="mt-3 rounded-xl bg-gela-green px-4 py-2 text-sm font-black text-white transition hover:bg-gela-green-dark">
                {copy.save}
              </button>
            </form>
          ))}
        </div>
      )}
    </section>
  );
}
