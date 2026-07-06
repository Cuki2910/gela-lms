import { ArrowLeft, BookOpen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { requireRole } from "@/server/auth/session";
import { createCourseAction } from "@/features/courses/actions";

export const metadata: Metadata = {
  title: "Create course | GELA online",
};

export default async function NewCoursePage() {
  await requireRole("teacher");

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
          <span className="text-xs font-black uppercase tracking-wider text-[#72bf44]">New course</span>
          <h1 className="mt-1 text-3xl font-black text-slate-900">Create course</h1>
        </div>
      </div>

      <form action={createCourseAction} className="space-y-6">
        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="mb-2 block text-sm font-bold text-slate-700">
                Course title
              </label>
              <input
                id="title"
                name="title"
                type="text"
                required
                placeholder="e.g. Grade 2 English"
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-[#72bf44] focus:ring-2 focus:ring-[#72bf44]/15"
              />
            </div>
            <div>
              <label htmlFor="description" className="mb-2 block text-sm font-bold text-slate-700">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                placeholder="Short description of the course..."
                className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm font-semibold outline-none focus:border-[#72bf44] focus:ring-2 focus:ring-[#72bf44]/15"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="flex h-12 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#72bf44] to-[#5ea338] px-6 text-sm font-black text-white shadow-xl shadow-[#72bf44]/25 transition hover:-translate-y-0.5"
        >
          <BookOpen className="h-4 w-4" />
          Create course
        </button>
      </form>
    </div>
  );
}
