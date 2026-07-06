import React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Circle, Plus, BookOpen, FileText, Trophy } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { requireUser, hasRole } from "@/server/auth/session";
import { getCourseWithSections, getEnrollment } from "@/features/courses/queries";
import { addSectionAction, addActivityAction } from "@/features/courses/actions";

export const metadata: Metadata = {
  title: "Course detail | GELA online",
};

const activityIcons: Record<string, typeof BookOpen> = {
  lesson: BookOpen,
  quiz: Trophy,
  assignment: FileText,
};

const activityHref = (act: { id: string; type: string }) => {
  if (act.type === "quiz") return `/quizzes/${act.id}`;
  if (act.type === "assignment") return `/assignments/${act.id}`;
  return `/lessons/${act.id}`;
};

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const user = await requireUser();
  const course = await getCourseWithSections(courseId, user.id);
  if (!course) notFound();

  const enrollment = await getEnrollment(user.id, courseId);
  const isTeacher = hasRole(user, "teacher");
  const canEdit = isTeacher || enrollment?.role === "teacher";

  const totalActivities = course.sections.reduce((sum, s) => sum + s.totalCount, 0);
  const completedActivities = course.sections.reduce((sum, s) => sum + s.completedCount, 0);
  const progress = totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/courses"
          className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm transition-all hover:bg-slate-100"
        >
          <ArrowLeft className="h-5 w-5 text-slate-600" />
        </Link>
        <div className="flex-1">
          <span className="text-xs font-black uppercase tracking-wider text-[#72bf44]">Course</span>
          <h1 className="mt-1 text-3xl font-black leading-none text-slate-800">
            {course.title}
          </h1>
        </div>
        <div className="hidden items-center gap-3 md:flex">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-[#72bf44]">
            {completedActivities}/{totalActivities} activities
          </span>
          <span className="rounded-full bg-[#ffd101]/20 px-3 py-1 text-xs font-black text-amber-700">
            {progress}%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left: Sections & Activities */}
        <div className="space-y-6 lg:col-span-2">
          <h2 className="text-xl font-black text-slate-800">
            Learning path 🗺️
          </h2>

          <div className="space-y-6">
            {course.sections.map((section) => (
              <div
                key={section.id}
                className={`rounded-[2rem] border bg-white p-6 shadow-sm transition-all ${
                  section.completedCount === section.totalCount && section.totalCount > 0
                    ? "border-green-100 bg-gradient-to-br from-white to-green-50/10"
                    : "border-slate-100"
                }`}
              >
                {/* Section Header */}
                <div className="mb-4 flex items-start justify-between border-b border-slate-50 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">{section.title}</h3>
                    {section.summary ? (
                      <p className="mt-1 text-sm text-slate-500">{section.summary}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500">
                      {section.completedCount}/{section.totalCount}
                    </span>
                    {section.completedCount === section.totalCount && section.totalCount > 0 ? (
                      <CheckCircle2 className="h-6 w-6 fill-green-100 text-[#72bf44]" />
                    ) : (
                      <Circle className="h-6 w-6 text-slate-300" />
                    )}
                  </div>
                </div>

                {/* Activities */}
                <div className="space-y-3">
                  {section.activities.map((act) => {
                    const Icon = activityIcons[act.type] ?? BookOpen;
                    return (
                      <div
                        key={act.id}
                        className="group flex items-center justify-between rounded-2xl border border-slate-100/50 bg-slate-50/50 p-3.5 transition-all hover:bg-white hover:shadow-md"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`rounded-full p-1.5 ${
                              act.completed ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            {act.completed ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : (
                              <Icon className="h-4 w-4" />
                            )}
                          </div>
                          <span
                            className={`text-sm font-semibold transition-colors ${
                              act.completed
                                ? "text-slate-500 line-through"
                                : "text-slate-700 group-hover:text-[#72bf44]"
                            }`}
                          >
                            {act.title}
                          </span>
                        </div>
                        <Link
                          href={activityHref(act)}
                          className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                            act.completed
                              ? "bg-slate-100 text-slate-400 hover:bg-slate-200"
                              : "bg-[#72bf44] text-white shadow-sm hover:bg-[#5ea338]"
                          }`}
                        >
                          {act.completed ? "Review" : "Start"}
                        </Link>
                      </div>
                    );
                  })}
                </div>

                {/* Teacher: Add activity */}
                {canEdit ? (
                  <form action={addActivityAction} className="mt-4 flex items-center gap-2">
                    <input type="hidden" name="sectionId" value={section.id} />
                    <input type="hidden" name="courseId" value={courseId} />
                    <input
                      name="title"
                      type="text"
                      placeholder="New activity title..."
                      required
                      className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-[#72bf44]"
                    />
                    <select
                      name="type"
                      className="h-10 rounded-xl border border-slate-200 bg-white px-2 text-sm font-semibold"
                    >
                      <option value="lesson">Lesson</option>
                      <option value="quiz">Quiz</option>
                      <option value="assignment">Assignment</option>
                    </select>
                    <button
                      type="submit"
                      className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-500 transition hover:bg-[#72bf44] hover:text-white"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </form>
                ) : null}
              </div>
            ))}
          </div>

          {/* Teacher: Add section */}
          {canEdit ? (
            <form action={addSectionAction} className="flex items-center gap-3">
              <input type="hidden" name="courseId" value={courseId} />
              <input
                name="title"
                type="text"
                placeholder="New section title (e.g. Week 36 — Lesson 1)..."
                required
                className="h-12 flex-1 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-[#72bf44] focus:ring-2 focus:ring-[#72bf44]/15"
              />
              <button
                type="submit"
                className="flex h-12 items-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-black text-white transition hover:bg-[#72bf44]"
              >
                <Plus className="h-4 w-4" />
                Add section
              </button>
            </form>
          ) : null}
        </div>

        {/* Right: Stats */}
        <div className="space-y-6">
          <div className="rounded-[2rem] border border-white/70 bg-white p-6 shadow-xl shadow-emerald-950/5">
            <h3 className="border-b border-slate-50 pb-3 text-xl font-black text-slate-800">
              Progress 🏆
            </h3>
            <div className="mt-5 space-y-4">
              <div className="flex items-center gap-4 rounded-2xl bg-[#e8f5e1] p-4">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-sm">
                  <CheckCircle2 className="h-5 w-5 text-[#72bf44]" />
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">Completed</span>
                  <span className="text-sm font-black text-slate-700">
                    {completedActivities} / {totalActivities} Activities
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-slate-500">Progress</span>
                  <span className="font-black text-[#72bf44]">{progress}%</span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-white">
                  <div
                    className="h-full rounded-full bg-[#72bf44] transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {course.description ? (
            <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-black uppercase tracking-wider text-slate-400">Description</h3>
              <p className="text-sm font-semibold leading-6 text-slate-600">{course.description}</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
