import { ArrowLeft, BookOpen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { requireUser } from '@/server/auth/session';
import { createCourseAction } from "@/features/courses/actions";
import { getEnrolledCourses } from '@/features/courses/queries';
import { ActionError } from '@/components/shared/action-error';

export const metadata: Metadata = {
  title: "Create course | GELA online",
};

export default async function NewCoursePage({ searchParams }: { searchParams: Promise<{ error?: string; ref?: string }> }) {
  const [user, { error, ref }] = await Promise.all([requireUser(), searchParams]);
  const isEnglish = user.locale === 'en-US';
  const copy = isEnglish ? {
    eyebrow: 'New course', title: 'Create course', courseTitle: 'Course title', courseTitleHint: 'e.g. Grade 2 English', description: 'Description', descriptionHint: 'Short description of the course...', template: 'Course template', empty: 'Start empty', shift: 'Shift copied dates (days)', shiftHint: 'Copies sections, groups, activities, resources, quiz questions/options, prerequisites, and shifts activity deadlines.', submit: 'Create course',
  } : {
    eyebrow: 'Khóa học mới', title: 'Tạo khóa học', courseTitle: 'Tên khóa học', courseTitleHint: 'VD: Tiếng Anh lớp 2', description: 'Mô tả', descriptionHint: 'Mô tả ngắn về khóa học...', template: 'Mẫu khóa học', empty: 'Bắt đầu trống', shift: 'Dịch ngày sao chép (ngày)', shiftHint: 'Sao chép phần học, nhóm, hoạt động, tài nguyên, câu hỏi/đáp án quiz, điều kiện tiên quyết và dịch hạn hoạt động.', submit: 'Tạo khóa học',
  };
  const templates = (await getEnrolledCourses(user.id)).filter((course) => course.enrollmentRole === 'teacher');
  const codeLabel = isEnglish ? 'Course code' : 'M\u00e3 kh\u00f3a h\u1ecdc';
  const startLabel = isEnglish ? 'Start date' : 'Ng\u00e0y b\u1eaft đầu';
  const endLabel = isEnglish ? 'End date' : 'Ng\u00e0y kết thúc';

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="flex items-center gap-4">
        <Link
          href="/courses"
          className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm transition hover:bg-slate-100"
        >
          <ArrowLeft className="h-5 w-5 text-slate-600" />
        </Link>
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-gela-green">{copy.eyebrow}</span>
          <h1 className="mt-1 text-3xl font-black text-slate-900">{copy.title}</h1>
        </div>
      </div>

      <ActionError code={error} locale={user.locale} reference={ref} />

      <form action={createCourseAction} className="space-y-6">
        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="mb-2 block text-sm font-bold text-slate-700">
                {copy.courseTitle}
              </label>
              <input
                id="title"
                name="title"
                type="text"
                required
                placeholder={copy.courseTitleHint}
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15"
              />
            </div>
            <div>
              <label htmlFor="code" className="mb-2 block text-sm font-bold text-slate-700">{codeLabel}</label>
              <input id="code" name="code" type="text" required pattern="[A-Za-z0-9-]{3,32}" placeholder="GELA-ENG-02" className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold uppercase outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="startDate" className="mb-2 block text-sm font-bold text-slate-700">{startLabel}</label><input id="startDate" name="startDate" type="datetime-local" required className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15" /></div>
              <div><label htmlFor="endDate" className="mb-2 block text-sm font-bold text-slate-700">{endLabel}</label><input id="endDate" name="endDate" type="datetime-local" required className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15" /></div>
            </div>
            <div>
              <label htmlFor="description" className="mb-2 block text-sm font-bold text-slate-700">
                {copy.description}
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                placeholder={copy.descriptionHint}
                className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15"
              />
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
          <div className="space-y-4">
            <div>
              <label htmlFor="templateCourseId" className="mb-2 block text-sm font-bold text-slate-700">
                {copy.template}
              </label>
              <select
                id="templateCourseId"
                name="templateCourseId"
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15"
              >
                <option value="">{copy.empty}</option>
                {templates.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="templateDateShiftDays" className="mb-2 block text-sm font-bold text-slate-700">
                {copy.shift}
              </label>
              <input
                id="templateDateShiftDays"
                name="templateDateShiftDays"
                type="number"
                min={-3650}
                max={3650}
                defaultValue={0}
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15"
              />
              <p className="mt-2 text-xs font-medium text-slate-500">{copy.shiftHint}</p>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="flex h-12 items-center gap-2 rounded-2xl bg-gradient-to-r from-gela-green to-gela-green-dark px-6 text-sm font-black text-white shadow-xl shadow-gela-green/25 transition hover:-translate-y-0.5"
        >
          <BookOpen className="h-4 w-4" />
          {copy.submit}
        </button>
      </form>
    </div>
  );
}
