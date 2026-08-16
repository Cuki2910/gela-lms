'use client';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, Eye, FileUp, Mic2, PencilLine, Plus, Video, X } from 'lucide-react';
import { createAssignmentAction } from '@/features/courses/actions';

type Intent = 'recording' | 'written' | 'upload' | 'combined';
type Props = {
  courseId: string;
  sectionId: string;
  sectionTitle: string;
  groups: { id: string; name: string }[];
  locale: string;
  timezone: string;
  embedded?: boolean;
  compact?: boolean;
  onCreated?: () => void;
};

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-gela-green focus:ring-2 focus:ring-gela-green/15';

const SAMPLES: Record<Intent, { vi: { title: string; description: string }; en: { title: string; description: string } }> = {
  recording: {
    vi: { title: 'Ghi âm Daily Routines', description: 'Ghi âm một đoạn hội thoại 1–2 phút về thói quen hằng ngày. Nói rõ ràng và dùng ít nhất 5 từ vựng trong bài.' },
    en: { title: 'Daily Routines voice recording', description: 'Record a clear 1–2 minute dialogue about daily routines. Use at least five words from the lesson.' },
  },
  written: {
    vi: { title: 'Viết về một ngày của em', description: 'Viết 80–100 từ mô tả một ngày của em. Kiểm tra chính tả trước khi nộp.' },
    en: { title: 'Write about your day', description: 'Write 80–100 words about your day. Check spelling before submitting.' },
  },
  upload: {
    vi: { title: 'Nộp bài tập về nhà', description: 'Hoàn thành bài tập, chụp ảnh hoặc tải tệp bài làm lên hệ thống.' },
    en: { title: 'Upload your homework', description: 'Complete your homework and upload a photo or file.' },
  },
  combined: {
    vi: { title: 'N\u1ed9p b\u00e0i vi\u1ebft k\u00e8m t\u1ec7p', description: 'Vi\u1ebft c\u00e2u tr\u1ea3 l\u1eddi v\u00e0 \u0111\u00ednh k\u00e8m t\u1ec7p b\u00e0i l\u00e0m.' },
    en: { title: 'Written response with attachment', description: 'Write a response and attach your assignment file.' },
  },
};

const INTENT_CHOICES = [
  { id: 'recording' as const, Icon: Mic2, vi: 'Thu âm', en: 'Record audio' },
  { id: 'written' as const, Icon: PencilLine, vi: 'Viết câu trả lời', en: 'Write an answer' },
  { id: 'upload' as const, Icon: FileUp, vi: 'Gửi hình hoặc tệp', en: 'Send a photo or file' },
];

const DUE_SHORTCUTS: [number, string, string][] = [[1, 'Tomorrow', 'Ngày mai'], [3, 'In 3 days', 'Sau 3 ngày'], [7, 'Next week', 'Tuần sau']];

export function AssignmentCreator({
  courseId,
  sectionId,
  sectionTitle,
  groups,
  locale,
  embedded = false,
  compact = false,
  onCreated,
}: Props) {
  const en = locale.startsWith('en');
  const [open, setOpen] = useState(embedded);
  const [intent, setIntent] = useState<Intent>('recording');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [isGraded, setIsGraded] = useState(true);
  const [maxGrade, setMaxGrade] = useState(100);
  const [groupId, setGroupId] = useState('');
  const [allowResubmit, setAllowResubmit] = useState(false);
  const [publishNow, setPublishNow] = useState(true);
  const [materialVideoUrl, setMaterialVideoUrl] = useState('');
  const [materialVideo, setMaterialVideo] = useState<File | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<{ href: string; published: boolean } | null>(null);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  const applySample = (next: Intent) => {
    setIntent(next);
    const sample = SAMPLES[next][en ? 'en' : 'vi'];
    setTitle(sample.title);
    setDescription(sample.description);
  };

  const quickDate = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(20, 0, 0, 0);
    setDueDate(new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  };

  const valid = title.trim().length >= 3 && description.trim().length >= 10 && (!publishNow || Boolean(dueDate));
  const dueText = dueDate
    ? new Date(dueDate).toLocaleString(locale, { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    : (en ? 'Not selected' : 'Chưa chọn');

  const submit = () => startTransition(async () => {
    setError('');
    const formData = new FormData();
    formData.set('payload', JSON.stringify({ courseId, sectionId, groupId, intent, title, description, dueDate, publishNow, isGraded, maxGrade, allowResubmit, materialVideoUrl }));
    if (materialVideo) formData.set('materialVideo', materialVideo);
    const r = await createAssignmentAction(formData);
    if (r.success) {
      setConfirm(false);
      if (embedded) {
        onCreated?.();
      } else {
        setResult({ href: r.href, published: publishNow });
      }
    }
    else setError(en ? 'Could not create the assignment. Your work is still here.' : 'Chưa tạo được bài. Nội dung vẫn được giữ; hãy thử lại.');
  });

  const close = () => {
    if ((title || description) && !result && !confirm && !window.confirm(en ? 'Discard this assignment?' : 'Bỏ nội dung đang soạn?')) return;
    setOpen(false); setConfirm(false); setResult(null);
  };

  return (
    <>
      {!embedded ? <button
        id={`create-activity-${sectionId}`}
        onClick={() => setOpen(true)}
        className={compact ? "inline-flex items-center gap-1.5 rounded-lg border border-gela-green/30 bg-gela-green/5 px-2.5 py-1.5 text-xs font-black text-gela-green-dark transition hover:bg-gela-green/10" : "mt-4 w-full rounded-2xl border-2 border-dashed border-gela-green/40 bg-gela-green/5 px-4 py-3 text-left transition hover:bg-gela-green/10"}
      >
        <span className={`flex items-center gap-2 ${compact ? "" : "text-sm"} font-black text-gela-green-dark`}>
          <Plus className="h-4 w-4" />{compact ? (en ? 'Add assignment' : 'Giao bài tập') : (en ? 'Give students an assignment in this section' : 'Giao bài cho học sinh trong phần này')}
        </span>
        {!compact ? <span className="mt-1 block pl-6 text-xs font-semibold text-slate-500">{sectionTitle}</span> : null}
      </button> : null}

      {open ? (
        <div
          className={embedded ? '' : 'fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/45 backdrop-blur-sm sm:items-center sm:p-5'}
          role={embedded ? undefined : 'dialog'}
          aria-modal={embedded ? undefined : true}
        >
          <div className={embedded ? 'w-full overflow-hidden rounded-[2rem] bg-[#f7faf4] shadow-sm' : 'max-h-[95vh] w-full max-w-2xl overflow-y-auto rounded-t-[2rem] bg-[#f7faf4] shadow-2xl sm:rounded-[2rem]'}>
            {!embedded ? <header className="sticky top-0 z-10 flex justify-between border-b bg-white/95 px-5 py-4">
              <div>
                <h2 className="text-xl font-black text-slate-800">{en ? 'Give students an assignment' : 'Giao bài cho học sinh'}</h2>
                <p className="text-sm font-semibold text-gela-green-dark">{sectionTitle}</p>
              </div>
              <button onClick={close} className="flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-600">
                {en ? 'Close' : 'Đóng'}<X className="h-4 w-4" />
              </button>
            </header> : null}

            <main className="space-y-6 p-5 sm:p-6">
              {result ? (
                <Success result={result} title={title} href={result.href} en={en} close={close} />
              ) : confirm ? (
                <ConfirmStep title={title} groupId={groupId} publishNow={publishNow} dueText={dueText} error={error} pending={pending} en={en} onBack={() => setConfirm(false)} onSubmit={submit} />
              ) : (
                <>
                  <section>
                    <h3 className="text-base font-black text-slate-800">{en ? 'What should students do?' : 'Em muốn học sinh làm gì?'}</h3>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {[...INTENT_CHOICES, { id: 'combined' as const, Icon: FileUp, vi: 'V\u0103n b\u1ea3n + t\u1ec7p', en: 'Text + file' }].map(({ id, Icon, vi, en: enLabel }) => (
                        <button
                          key={id}
                          onClick={() => applySample(id)}
                          className={`rounded-2xl border-2 p-3 text-left transition ${intent === id ? 'border-gela-green bg-[#e8f5e1]' : 'border-slate-200 bg-white'}`}
                        >
                          <Icon className="h-5 w-5 text-gela-green-dark" />
                          <span className="mt-2 block text-sm font-black text-slate-800">{en ? enLabel : vi}</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-3">
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-black text-slate-800">{en ? 'Assignment name' : 'Tên bài tập'} *</span>
                      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={en ? 'Example: Daily Routines recording' : 'Ví dụ: Ghi âm Daily Routines'} className={inputClass} />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-black text-slate-800">{en ? 'What should students do?' : 'Học sinh cần làm gì?'} *</span>
                      <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={`${inputClass} resize-none`} />
                    </label>
                    <button onClick={() => applySample(intent)} className="text-xs font-black text-gela-green-dark">{en ? 'Use sample instructions' : 'Dùng nội dung mẫu'}</button>
                  </section>

                  <section className="rounded-2xl border border-gela-green/20 bg-[#e8f5e1]/35 p-4">
                    <div className="flex items-center gap-2 text-sm font-black text-slate-800"><Video className="h-4 w-4 text-gela-green-dark" />{en ? 'Assignment material (optional)' : 'Tài liệu giao bài (không bắt buộc)'}</div>
                    <p className="mt-1 text-xs font-semibold text-slate-500">{en ? 'Add one video for students to watch before they submit.' : 'Thêm một video để học sinh xem trước khi nộp bài.'}</p>
                    <label className="mt-3 block">
                      <span className="mb-1.5 block text-xs font-bold text-slate-700">{en ? 'Video link' : 'Đường dẫn video'}</span>
                      <input value={materialVideoUrl} onChange={(e) => { setMaterialVideoUrl(e.target.value); if (e.target.value) setMaterialVideo(null); }} placeholder="https://youtube.com/..." className={inputClass} disabled={Boolean(materialVideo)} />
                    </label>
                    <div className="my-3 flex items-center gap-3 text-xs font-bold text-slate-400 before:h-px before:flex-1 before:bg-gela-green/20 after:h-px after:flex-1 after:bg-gela-green/20">{en ? 'or' : 'hoặc'}</div>
                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-gela-green/35 bg-white px-3.5 py-3 text-sm font-bold text-slate-700 transition hover:border-gela-green">
                      <span className="flex min-w-0 items-center gap-2"><FileUp className="h-4 w-4 shrink-0 text-gela-green-dark" /><span className="truncate">{materialVideo ? materialVideo.name : (en ? 'Upload MP4 or WebM (max 200 MB)' : 'Tải video MP4 hoặc WebM (tối đa 200 MB)')}</span></span>
                      <span className="shrink-0 text-xs font-black text-gela-green-dark">{en ? 'Choose' : 'Chọn tệp'}</span>
                      <input type="file" accept="video/mp4,video/webm,.mp4,.webm" className="sr-only" onChange={(e) => { const file = e.target.files?.[0] ?? null; setMaterialVideo(file); if (file) setMaterialVideoUrl(''); }} />
                    </label>
                    {materialVideo ? <button onClick={() => setMaterialVideo(null)} className="mt-2 text-xs font-black text-red-600">{en ? 'Remove selected video' : 'Bỏ video đã chọn'}</button> : null}
                  </section>

                  <section>
                    <h3 className="text-base font-black text-slate-800">{en ? 'When is it due?' : 'Khi nào cần nộp?'}</h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {DUE_SHORTCUTS.map(([days, labelEn, labelVi]) => (
                        <button key={labelEn} onClick={() => quickDate(days)} className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-bold text-slate-700 hover:border-gela-green">
                          {en ? labelEn : labelVi}
                        </button>
                      ))}
                    </div>
                    <input type="datetime-local" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={`${inputClass} mt-2`} />
                  </section>

                  <section className="flex flex-wrap items-center gap-3">
                    <h3 className="w-full text-base font-black text-slate-800">{en ? 'Is this graded?' : 'Bài này có tính điểm không?'}</h3>
                    <button onClick={() => setIsGraded(true)} className={`rounded-xl border-2 px-4 py-2 text-sm font-black ${isGraded ? 'border-gela-green bg-[#e8f5e1] text-[#397a21]' : 'border-slate-200 bg-white text-slate-600'}`}>{en ? 'Yes' : 'Có'}</button>
                    <button onClick={() => setIsGraded(false)} className={`rounded-xl border-2 px-4 py-2 text-sm font-black ${!isGraded ? 'border-gela-green bg-[#e8f5e1] text-[#397a21]' : 'border-slate-200 bg-white text-slate-600'}`}>{en ? 'No' : 'Không'}</button>
                    {isGraded ? (
                      <input type="number" min={1} max={1000} value={maxGrade} onChange={(e) => setMaxGrade(Number(e.target.value))} aria-label={en ? 'Maximum grade' : 'Điểm tối đa'} className={`${inputClass} w-24`} />
                    ) : null}
                  </section>

                  <details className="rounded-2xl border border-slate-200 bg-white p-4">
                    <summary className="flex cursor-pointer items-center justify-between text-sm font-black text-slate-800">
                      {en ? 'More options (optional)' : 'Thêm lựa chọn (không bắt buộc)'}<ChevronDown className="h-4 w-4" />
                    </summary>
                    <div className="mt-4 space-y-3">
                      <label className="block text-sm font-bold text-slate-700">
                        {en ? 'Give to' : 'Giao cho'}
                        <select value={groupId} onChange={(e) => setGroupId(e.target.value)} className={`${inputClass} mt-1.5`}>
                          <option value="">{en ? 'All students' : 'Tất cả học sinh'}</option>
                          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                        </select>
                      </label>
                      <label className="flex items-center gap-2.5 text-sm font-bold text-slate-700">
                        <input type="checkbox" checked={allowResubmit} onChange={(e) => setAllowResubmit(e.target.checked)} className="h-4 w-4 accent-gela-green" />
                        {en ? 'Allow students to submit again' : 'Cho phép học sinh nộp lại'}
                      </label>
                      <label className="flex items-center gap-2.5 text-sm font-bold text-slate-700">
                        <input type="checkbox" checked={!publishNow} onChange={(e) => setPublishNow(!e.target.checked)} className="h-4 w-4 accent-gela-green" />
                        {en ? 'Save for later; do not show students yet' : 'Lưu để sửa sau; chưa giao cho học sinh'}
                      </label>
                      <details className="rounded-xl bg-slate-50 p-3">
                        <summary className="cursor-pointer text-sm font-black text-slate-700"><Eye className="mr-1.5 inline h-4 w-4" />{en ? 'See what students will see' : 'Xem học sinh sẽ thấy gì'}</summary>
                        <div className="mt-3 rounded-xl bg-white p-4 shadow-sm">
                          <h4 className="font-black text-slate-800">{title || '—'}</h4>
                          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{description || '—'}</p>
                          <p className="mt-3 text-xs font-bold text-slate-400">{dueText}</p>
                        </div>
                      </details>
                    </div>
                  </details>
                </>
              )}
            </main>

            {!result && !confirm ? (
              <footer className="sticky bottom-0 flex items-center justify-between border-t bg-white px-5 py-4">
                <button onClick={close} className="rounded-xl px-4 py-2 text-sm font-black text-slate-500">{en ? 'Cancel' : 'Hủy'}</button>
                <button disabled={!valid} onClick={() => setConfirm(true)} className="rounded-xl bg-gela-green px-5 py-3 text-sm font-black text-white shadow-lg disabled:opacity-40">
                  {publishNow ? (en ? 'Create and give to students' : 'Tạo và giao cho học sinh') : (en ? 'Save for later' : 'Lưu để sửa sau')}
                </button>
              </footer>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

function ConfirmStep({ title, groupId, publishNow, dueText, error, pending, en, onBack, onSubmit }: { title: string; groupId: string; publishNow: boolean; dueText: string; error: string; pending: boolean; en: boolean; onBack: () => void; onSubmit: () => void }) {
  return (
    <div className="mx-auto max-w-lg py-6 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#e8f5e1] text-gela-green-dark"><Check className="h-8 w-8" /></div>
      <h3 className="mt-5 text-2xl font-black text-slate-800">{publishNow ? (en ? 'Ready to give this assignment?' : 'Sẵn sàng giao bài?') : (en ? 'Save this for later?' : 'Lưu để sửa sau?')}</h3>
      <p className="mt-3 text-slate-600">
        {publishNow
          ? (en ? `Give "${title}" to ${groupId ? 'the selected group' : 'all students'}?` : `Giao "${title}" cho ${groupId ? 'nhóm đã chọn' : 'cả lớp'}?`)
          : (en ? `Students will not see "${title}" yet.` : `Học sinh chưa nhìn thấy "${title}".`)}
      </p>
      <p className="mt-2 font-black text-slate-800">{en ? 'Due:' : 'Hạn nộp:'} {dueText}</p>
      {error ? <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-600">{error}</p> : null}
      <div className="mt-7 flex justify-center gap-3">
        <button onClick={onBack} className="rounded-xl border bg-white px-5 py-3 font-black text-slate-700">{en ? 'Go back' : 'Quay lại sửa'}</button>
        <button onClick={onSubmit} disabled={pending} className="rounded-xl bg-gela-green px-6 py-3 font-black text-white disabled:opacity-50">
          {pending ? (en ? 'Creating…' : 'Đang tạo…') : (publishNow ? (en ? 'Give assignment' : 'Giao bài') : (en ? 'Save' : 'Lưu'))}
        </button>
      </div>
    </div>
  );
}

function Success({ result, title, href, en, close }: { result: { published: boolean }; title: string; href: string; en: boolean; close: () => void }) {
  return (
    <div className="py-8 text-center">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gela-green text-white"><Check className="h-10 w-10" /></div>
      <h3 className="mt-5 text-2xl font-black text-slate-800">{result.published ? (en ? 'Assignment given to students.' : 'Đã giao bài cho học sinh.') : (en ? 'Saved. Students cannot see it yet.' : 'Đã lưu. Học sinh chưa nhìn thấy bài này.')}</h3>
      <p className="mt-2 text-slate-500">{title}</p>
      <div className="mt-7 flex justify-center gap-3">
        <Link href={href} className="rounded-xl bg-slate-900 px-5 py-3 font-black text-white">{en ? 'View assignment' : 'Xem bài tập'}</Link>
        <button onClick={close} className="rounded-xl border bg-white px-5 py-3 font-black text-slate-700">{en ? 'Close' : 'Đóng'}</button>
      </div>
    </div>
  );
}
