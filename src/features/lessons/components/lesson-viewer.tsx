'use client';

import { ArrowLeft, CheckCircle, ExternalLink, LoaderCircle, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';

import { getSafeExternalVideoUrl, getSafeVideoEmbed } from '@/lib/video-embed';

import VocabularyFlashcards from './vocabulary-flashcards';
import { completeLessonFormAction, deleteLessonAction, recordActivityView } from '../actions';

type Activity = {
  id: string;
  title: string;
  description: string;
};

type Lesson = {
  id: string;
  activityId: string;
  contentHtml: string | null;
  videoUrl: string | null;
  videoDuration: number | null;
  estimatedTime: number | null;
  kind: 'standard' | 'flashcard';
  flashcards: {
    id: string;
    imageFileId: string | null;
    english: string;
    vietnamese: string;
    meaning: string;
    sortOrder: number;
  }[];
};

type Props = {
  lesson: Lesson;
  activity: Activity;
  initialCompleted: boolean;
  locale: string;
  canManage: boolean;
};

export default function LessonViewer({
  lesson,
  activity,
  initialCompleted,
  locale,
  canManage,
}: Props) {
  const router = useRouter();
  const isEnglish = locale.startsWith('en');
  const completed = initialCompleted;
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const externalVideoUrl = lesson.videoUrl ? getSafeExternalVideoUrl(lesson.videoUrl) : null;
  const embedVideoUrl = externalVideoUrl ? getSafeVideoEmbed(externalVideoUrl) : null;
  const deleteCopy = isEnglish ? {
    label: 'Delete lesson',
    pending: 'Deleting lesson...',
    confirmation: 'Delete this lesson permanently? Students will no longer be able to access it.',
    error: 'Could not delete this lesson.',
  } : {
    label: 'Xóa bài học',
    pending: 'Đang xóa bài học...',
    confirmation: 'Xóa vĩnh viễn bài học này? Học sinh sẽ không thể truy cập lại.',
    error: 'Không thể xóa bài học.',
  };

  const copy = isEnglish ? {
    back: 'Back',
    error: 'Could not save progress.',
    completionRuleError: 'This lesson is completed automatically by another activity rule.',
    eyebrow: lesson.kind === 'flashcard' ? 'Vocabulary practice' : 'Lesson',
    status: 'Lesson status',
    done: 'You completed this lesson.',
    todo: lesson.kind === 'flashcard'
      ? 'Review the cards, then mark the lesson complete.'
      : 'Review the lesson, then mark it complete.',
    complete: 'Complete lesson',
    completed: 'Completed',
    saving: 'Saving progress…',
  } : {
    back: 'Quay lại',
    error: 'Không thể lưu tiến trình.',
    completionRuleError: 'Bài học này được hoàn thành tự động theo một quy tắc khác.',
    eyebrow: lesson.kind === 'flashcard' ? 'Luyện tập từ vựng' : 'Bài học',
    status: 'Trạng thái bài học',
    done: 'Em đã hoàn thành bài học này.',
    todo: lesson.kind === 'flashcard'
      ? 'Hãy ôn các thẻ rồi đánh dấu hoàn thành bài học.'
      : 'Hãy xem bài học rồi đánh dấu hoàn thành.',
    complete: 'Hoàn thành bài học',
    completed: 'Đã hoàn thành',
    saving: 'Đang lưu tiến độ…',
  };

  useEffect(() => {
    void recordActivityView(activity.id);
  }, [activity.id]);

  const handleDelete = () => {
    if (!window.confirm(deleteCopy.confirmation)) return;
    setIsDeleting(true);
    startTransition(async () => {
      const result = await deleteLessonAction({ lessonId: lesson.id });
      if (!result.success) {
        setIsDeleting(false);
        window.alert(deleteCopy.error);
        return;
      }
      router.replace(`/courses/${result.courseId}`);
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7 pb-12">
      <header className="flex items-center gap-4">
        <button
          type="button"
          aria-label={copy.back}
          onClick={() => router.back()}
          className="grid h-12 w-12 place-items-center rounded-2xl border border-slate-100 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/25"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <span className="text-xs font-black uppercase tracking-[0.18em] text-gela-green">
            {copy.eyebrow}
          </span>
          <h1 className="mt-1 text-2xl font-black leading-tight text-slate-900 md:text-3xl">
            {activity.title}
          </h1>
        </div>
        {canManage ? <button type="button" onClick={handleDelete} disabled={isPending || isDeleting} className="ml-auto inline-flex h-11 items-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-black text-red-600 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-60">{isDeleting ? <><LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />{deleteCopy.pending}</> : <><Trash2 className="h-4 w-4" />{deleteCopy.label}</>}</button> : null}
      </header>

      <article className="space-y-6 overflow-hidden rounded-[2rem] border border-slate-100 bg-white p-5 shadow-lg sm:p-8">
        {embedVideoUrl && externalVideoUrl ? (
          <div>
            <div className="relative aspect-video overflow-hidden rounded-3xl border-4 border-slate-50 bg-slate-900 shadow-inner">
              <iframe
                src={embedVideoUrl}
                title={activity.title}
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-none"
              />
            </div>
            <a href={externalVideoUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-black text-[#397a21] transition hover:border-gela-green">
              {isEnglish ? 'Open on the video provider' : 'Mở trực tiếp trên nền tảng video'}
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        ) : null}

        <div className="space-y-5">
          {activity.description ? (
            <p className="text-lg font-bold leading-7 text-slate-700">{activity.description}</p>
          ) : null}

          {lesson.kind === 'flashcard' ? (
            <VocabularyFlashcards locale={locale} cards={lesson.flashcards} />
          ) : lesson.contentHtml ? (
            <div
              className="rounded-3xl border border-slate-100 bg-slate-50/70 p-6 leading-relaxed text-slate-700"
              dangerouslySetInnerHTML={{ __html: lesson.contentHtml }}
            />
          ) : null}
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row">
          <div className="flex items-center gap-3">
            <span className={`grid h-11 w-11 place-items-center rounded-full ${completed ? 'bg-[#e8f5e1] text-gela-green-dark' : 'bg-slate-100 text-slate-400'}`}>
              <CheckCircle className="h-6 w-6" />
            </span>
            <span>
              <strong className="block text-sm font-black text-slate-700">{copy.status}</strong>
              <span className="text-xs font-semibold text-slate-500">
                {completed ? copy.done : copy.todo}
              </span>
            </span>
          </div>

          <form action={completeLessonFormAction.bind(null, activity.id, lesson.id)}>
            <button
              type="submit"
              disabled={completed || isPending}
              className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-7 font-black shadow-md transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/25 sm:w-auto ${completed ? 'cursor-default border border-slate-200 bg-slate-100 text-slate-400 shadow-none' : 'bg-gela-green text-white hover:-translate-y-0.5 hover:bg-gela-green-dark'}`}
            >
              {completed ? copy.completed : isPending ? copy.saving : copy.complete}
            </button>
          </form>
        </div>
      </article>
    </div>
  );
}
