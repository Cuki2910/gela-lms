import { PencilLine, Send } from 'lucide-react';

import { saveAssignmentEditorAction } from '@/features/assignments/actions';
import { toDateTimeLocal } from '@/lib/date-time';

type Props = {
  assignment: {
    id: string;
    dueDate: Date | null;
    maxGrade: number | null;
    activity: { title: string; description: string | null; visible: boolean | null };
  };
  locale: string;
  timezone: string;
};

export function AssignmentTeacherEditor({ assignment, locale, timezone }: Props) {
  const en = locale.startsWith('en');
  const isPublished = assignment.activity.visible !== false;

  return (
    <section className="rounded-[30px] border border-gela-green/20 bg-white p-6 shadow-sm md:p-8">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div><p className="text-xs font-black uppercase tracking-wider text-gela-green-dark">{en ? 'Teacher workspace' : 'Không gian giáo viên'}</p><h2 className="mt-1 text-xl font-black text-slate-800">{en ? 'Edit assignment' : 'Chỉnh sửa bài tập'}</h2></div>
        <span className={`rounded-full px-3 py-1 text-xs font-black ${isPublished ? 'bg-[#e8f5e1] text-[#397a21]' : 'bg-amber-50 text-amber-700'}`}>{isPublished ? (en ? 'Published' : 'Đã phát hành') : (en ? 'Draft' : 'Bản nháp')}</span>
      </div>
      <form action={saveAssignmentEditorAction} className="mt-5 space-y-4">
        <input type="hidden" name="assignmentId" value={assignment.id} />
        <label className="block"><span className="mb-1.5 block text-sm font-black text-slate-800">{en ? 'Assignment name' : 'Tên bài tập'}</span><input name="title" required minLength={3} maxLength={160} defaultValue={assignment.activity.title} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15" /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-black text-slate-800">{en ? 'Instructions' : 'Hướng dẫn làm bài'}</span><textarea name="description" required minLength={10} maxLength={5000} rows={5} defaultValue={assignment.activity.description ?? ''} className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15" /></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className="mb-1.5 block text-sm font-black text-slate-800">{en ? 'Due date' : 'Hạn nộp'}</span><input name="dueDate" type="datetime-local" defaultValue={assignment.dueDate ? toDateTimeLocal(assignment.dueDate, timezone) : ''} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15" /></label><label className="block"><span className="mb-1.5 block text-sm font-black text-slate-800">{en ? 'Maximum grade' : 'Điểm tối đa'}</span><input name="maxGrade" type="number" min={0} max={1000} step="0.5" defaultValue={assignment.maxGrade ?? 0} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15" /></label></div>
        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5"><button name="intent" value="draft" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-black text-slate-700 transition hover:border-slate-300"><PencilLine className="h-4 w-4" />{en ? 'Save draft' : 'Lưu nháp'}</button><button name="intent" value="publish" className="inline-flex items-center gap-2 rounded-xl bg-gela-green px-4 py-2.5 text-sm font-black text-white transition hover:bg-gela-green-dark"><Send className="h-4 w-4" />{en ? 'Publish to students' : 'Phát hành cho học sinh'}</button></div>
      </form>
    </section>
  );
}
