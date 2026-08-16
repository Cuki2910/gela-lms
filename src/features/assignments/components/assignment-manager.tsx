'use client';

import {
  BookOpen,
  CheckCircle2,
  Clock3,
  FileText,
  Filter,
  Plus,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { AssignmentCreator } from './assignment-creator';
import {
  filterAssignmentManagerItems,
  getAssignmentManagerStats,
  type AssignmentManagerCourse,
  type AssignmentManagerFilter,
  type AssignmentManagerItem,
} from '../manager-model';
import { LessonCreator } from '@/features/lessons/components/lesson-creator';
import { formatDateTime } from '@/lib/date-time';

type CreatorTab = 'assignment' | 'lesson';

type Props = {
  courses: AssignmentManagerCourse[];
  items: AssignmentManagerItem[];
  initialCourseId?: string;
  locale: string;
  timezone: string;
};

export function AssignmentManager({
  courses,
  items,
  initialCourseId,
  locale,
  timezone,
}: Props) {
  const router = useRouter();
  const isEnglish = locale.startsWith('en');
  const initialCourse = courses.some((course) => course.id === initialCourseId)
    ? initialCourseId!
    : courses[0]?.id ?? '';
  const [courseId, setCourseId] = useState(initialCourse);
  const [sectionId, setSectionId] = useState(
    courses.find((course) => course.id === initialCourse)?.sections[0]?.id ?? '',
  );
  const [filter, setFilter] = useState<AssignmentManagerFilter>('all');
  const [creating, setCreating] = useState(false);
  const [creatorTab, setCreatorTab] = useState<CreatorTab>('assignment');

  const copy = isEnglish ? {
    eyebrow: 'Teacher workspace',
    title: 'Assignments & lessons',
    intro: 'Create activities, review drafts, and track grading work in one place.',
    create: 'Create activity',
    cancel: 'Back to activities',
    course: 'Course',
    section: 'Section',
    active: 'Active activities',
    grading: 'Submissions to grade',
    drafts: 'Drafts',
    assignmentTab: 'New assignment',
    lessonTab: 'Add lesson',
    allStudents: 'All students',
    noSection: 'This course has no sections. Add a section before creating an activity.',
    empty: 'No activities match this filter.',
    assignment: 'Assignment',
    lesson: 'Lesson',
    flashcards: 'Flashcards',
    standardLesson: 'Standard lesson',
    activeStatus: 'Active',
    draftStatus: 'Draft',
    due: 'Due',
    submitted: 'submitted',
    filters: 'Activity filters',
    all: 'All',
    needsGrading: 'Needs grading',
  } : {
    eyebrow: 'Không gian giáo viên',
    title: 'Quản lý bài tập và bài học',
    intro: 'Tạo hoạt động, xem bản nháp và theo dõi bài cần chấm tại một nơi.',
    create: 'Tạo hoạt động',
    cancel: 'Quay lại danh sách',
    course: 'Khóa học',
    section: 'Phần học',
    active: 'Hoạt động đang mở',
    grading: 'Bài nộp cần chấm',
    drafts: 'Bản nháp',
    assignmentTab: 'Giao bài mới',
    lessonTab: 'Thêm bài học',
    allStudents: 'Tất cả học sinh',
    noSection: 'Khóa học chưa có phần học. Hãy thêm phần học trước khi tạo hoạt động.',
    empty: 'Không có hoạt động phù hợp với bộ lọc.',
    assignment: 'Bài tập',
    lesson: 'Bài học',
    flashcards: 'Thẻ từ vựng',
    standardLesson: 'Bài học thường',
    activeStatus: 'Đang mở',
    draftStatus: 'B\u1ea3n nh\u00e1p',
    due: 'Hạn nộp',
    submitted: 'bài đã nộp',
    filters: 'Bộ lọc hoạt động',
    all: 'Tất cả',
    needsGrading: 'Cần chấm',
  };

  const selectedCourse = courses.find((course) => course.id === courseId) ?? courses[0];
  const selectedSection = selectedCourse?.sections.find(
    (section) => section.id === sectionId,
  ) ?? selectedCourse?.sections[0];
  const courseItems = useMemo(
    () => items.filter((item) => item.courseId === selectedCourse?.id),
    [items, selectedCourse?.id],
  );
  const visibleItems = useMemo(
    () => filterAssignmentManagerItems(items, filter, selectedCourse?.id),
    [filter, items, selectedCourse?.id],
  );
  const stats = getAssignmentManagerStats(courseItems);

  const handleCourseChange = (nextCourseId: string) => {
    const nextCourse = courses.find((course) => course.id === nextCourseId);
    setCourseId(nextCourseId);
    setSectionId(nextCourse?.sections[0]?.id ?? '');
  };

  const handleCreated = () => {
    setCreating(false);
    router.refresh();
  };

  const filterOptions: { value: AssignmentManagerFilter; label: string }[] = [
    { value: 'all', label: copy.all },
    { value: 'assignment', label: copy.assignment },
    { value: 'lesson', label: copy.lesson },
    { value: 'needs-grading', label: copy.needsGrading },
    { value: 'draft', label: copy.drafts },
  ];

  return (
    <div className="space-y-6 pb-10">
      <header className="overflow-hidden rounded-[2rem] bg-slate-900 px-5 py-6 text-white shadow-xl sm:px-8 sm:py-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-gela-gold">
              <Sparkles className="h-4 w-4" />
              {copy.eyebrow}
            </p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
              {copy.title}
            </h1>
            <p className="mt-3 font-semibold leading-6 text-slate-300">
              {copy.intro}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreating((current) => !current)}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gela-green px-5 py-3 font-black text-white shadow-lg transition hover:bg-[#63ad39] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-gold/50"
          >
            {creating ? null : <Plus className="h-5 w-5" />}
            {creating ? copy.cancel : copy.create}
          </button>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-3" aria-label={copy.title}>
        <SummaryCard label={copy.active} value={stats.active} tone="green" />
        <SummaryCard label={copy.grading} value={stats.needsGrading} tone="gold" />
        <SummaryCard label={copy.drafts} value={stats.drafts} tone="slate" />
      </section>

      <section className="rounded-[2rem] border border-white bg-white/90 p-4 shadow-sm sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-sm font-black text-slate-700">{copy.course}</span>
            <select
              aria-label={copy.course}
              value={selectedCourse?.id ?? ''}
              onChange={(event) => handleCourseChange(event.target.value)}
              className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3 font-bold text-slate-800 outline-none focus:border-gela-green focus:ring-4 focus:ring-gela-green/15"
            >
              {courses.map((course) => (
                <option key={course.id} value={course.id}>{course.title}</option>
              ))}
            </select>
          </label>

          {creating ? (
            <label className="space-y-1.5">
              <span className="text-sm font-black text-slate-700">{copy.section}</span>
              <select
                aria-label={copy.section}
                value={selectedSection?.id ?? ''}
                disabled={!selectedCourse?.sections.length}
                onChange={(event) => setSectionId(event.target.value)}
                className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3 font-bold text-slate-800 outline-none disabled:cursor-not-allowed disabled:bg-slate-100 focus:border-gela-green focus:ring-4 focus:ring-gela-green/15"
              >
                {selectedCourse?.sections.map((section) => (
                  <option key={section.id} value={section.id}>{section.title}</option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      </section>

      {creating ? (
        <section className="rounded-[2rem] border border-slate-100 bg-[#f7faf4] p-4 shadow-sm sm:p-6">
          {!selectedSection ? (
            <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 font-bold text-amber-800">
              {copy.noSection}
            </p>
          ) : (
            <>
              <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-white p-1.5 shadow-sm" role="tablist">
                <CreatorTabButton
                  active={creatorTab === 'assignment'}
                  icon={FileText}
                  label={copy.assignmentTab}
                  onClick={() => setCreatorTab('assignment')}
                />
                <CreatorTabButton
                  active={creatorTab === 'lesson'}
                  icon={BookOpen}
                  label={copy.lessonTab}
                  onClick={() => setCreatorTab('lesson')}
                />
              </div>

              {creatorTab === 'assignment' ? (
                <AssignmentCreator
                  embedded
                  onCreated={handleCreated}
                  courseId={selectedCourse.id}
                  sectionId={selectedSection.id}
                  sectionTitle={selectedSection.title}
                  groups={selectedCourse.groups}
                  locale={locale}
                  timezone={timezone}
                />
              ) : (
                <LessonCreator
                  embedded
                  onCreated={handleCreated}
                  courseId={selectedCourse.id}
                  sectionId={selectedSection.id}
                  sectionTitle={selectedSection.title}
                  groups={selectedCourse.groups}
                  locale={locale}
                />
              )}
            </>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2" aria-label={copy.filters}>
            <Filter className="mr-1 h-4 w-4 text-slate-400" aria-hidden="true" />
            {filterOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
                className={`rounded-full px-4 py-2 text-sm font-black transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/25 ${
                  filter === option.value
                    ? 'bg-slate-900 text-white shadow-md'
                    : 'bg-white text-slate-600 shadow-sm hover:bg-[#e8f5e1] hover:text-gela-green-dark'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3">
            {visibleItems.map((item) => (
              <ActivityRow
                key={item.activityId}
                item={item}
                copy={copy}
                locale={locale}
                timezone={timezone}
              />
            ))}
            {!visibleItems.length ? (
              <p className="rounded-[2rem] border border-dashed border-slate-200 bg-white p-10 text-center font-bold text-slate-500">
                {copy.empty}
              </p>
            ) : null}
          </div>
        </section>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'green' | 'gold' | 'slate';
}) {
  const colors = {
    green: 'bg-[#e8f5e1] text-gela-green-dark',
    gold: 'bg-[#fff7cc] text-amber-700',
    slate: 'bg-slate-100 text-slate-600',
  };

  return (
    <article className="rounded-[1.75rem] border border-white bg-white p-5 shadow-sm">
      <span className={`inline-flex rounded-xl px-3 py-1 text-xs font-black ${colors[tone]}`}>
        {label}
      </span>
      <p className="mt-3 text-3xl font-black text-slate-900">{value}</p>
    </article>
  );
}

function CreatorTabButton({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: typeof FileText;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-black transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/25 ${
        active
          ? 'bg-gela-green text-white shadow-md'
          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function ActivityRow({
  item,
  copy,
  locale,
  timezone,
}: {
  item: AssignmentManagerItem;
  copy: Record<string, string>;
  locale: string;
  timezone: string;
}) {
  const Icon = item.type === 'assignment' ? FileText : BookOpen;
  const typeLabel = item.type === 'assignment'
    ? copy.assignment
    : item.lessonKind === 'flashcard'
      ? copy.flashcards
      : copy.standardLesson;

  return (
    <Link
      href={`/${item.type === 'assignment' ? 'assignments' : 'lessons'}/${item.activityId}`}
      className="group flex flex-col gap-4 rounded-[1.75rem] border border-white bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-gela-green/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/25 sm:flex-row sm:items-center"
    >
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#e8f5e1] text-gela-green-dark">
        <Icon className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <strong className="truncate text-base font-black text-slate-900">{item.title}</strong>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ${item.visible ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
            {item.visible ? copy.activeStatus : copy.draftStatus}
          </span>
        </span>
        <span className="mt-1 block text-sm font-semibold text-slate-500">
          {typeLabel} · {item.sectionTitle}
        </span>
        <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-slate-400">
          {item.dueDate ? (
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3.5 w-3.5" />
              {copy.due}: {formatDateTime(item.dueDate, locale, timezone)}
            </span>
          ) : null}
          {item.submittedCount > 0 ? (
            <span className="inline-flex items-center gap-1 text-amber-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {item.submittedCount} {copy.submitted}
            </span>
          ) : null}
        </span>
      </span>
    </Link>
  );
}
