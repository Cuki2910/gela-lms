import React from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, GraduationCap, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";

import { requireUser, hasRole } from "@/server/auth/session";
import { getEnrolledCourses, getAllCourses } from "@/features/courses/queries";
import { enrollAction } from "@/features/courses/actions";

export const metadata: Metadata = {
  title: "Mon hoc | GELA online",
};

export default async function CoursesPage() {
  const user = await requireUser();
  const isTeacherOrAdmin = hasRole(user, "teacher");
  const enrolledCourses = await getEnrolledCourses(user.id);
  const allCourses = isTeacherOrAdmin ? await getAllCourses() : [];

  // Courses not enrolled in (for browsing)
  const enrolledIds = new Set(enrolledCourses.map((c) => c?.id));
  const browseCourses = allCourses.filter((c) => !enrolledIds.has(c.id) && c.visible);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-black tracking-tight text-slate-900">
            <GraduationCap className="h-8 w-8 text-[#72bf44]" />
            Lop Hoc Cua Be 📚
          </h1>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            Chon mot mon hoc ben duoi de bat dau hoc tap va lam bai tap nhe!
          </p>
        </div>
        {isTeacherOrAdmin ? (
          <Link
            href="/courses/new"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#72bf44] px-5 py-3 text-sm font-black text-white shadow-lg shadow-[#72bf44]/20 transition hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" />
            Tao khoa hoc
          </Link>
        ) : null}
      </div>

      {/* Enrolled courses */}
      {enrolledCourses.length > 0 ? (
        <section className="space-y-5">
          <p className="text-sm font-black uppercase tracking-[0.24em] text-[#72bf44]">
            Khoa hoc cua toi
          </p>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {enrolledCourses.map((course) => {
              if (!course) return null;
              return (
                <article
                  key={course.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-xl shadow-emerald-950/5 transition duration-300 hover:-translate-y-1 hover:shadow-2xl"
                >
                  <div className="relative flex h-40 items-center justify-center bg-gradient-to-br from-[#e8f5e1] to-[#ccebba] p-6">
                    <div className="rounded-3xl bg-white p-4 shadow-md transition-transform duration-300 group-hover:scale-105">
                      <Image
                        src="/images/gela-logo.png"
                        alt={course.title}
                        width={90}
                        height={48}
                        className="h-auto w-auto"
                      />
                    </div>
                    <span className="absolute right-4 top-4 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-[#5ea338] backdrop-blur-md">
                      {course.enrollmentRole === "teacher" ? "Giao vien" : "Hoc sinh"}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between space-y-4 p-6">
                    <div className="space-y-2">
                      <h3 className="text-xl font-black leading-tight text-slate-800 transition-colors group-hover:text-[#72bf44]">
                        {course.title}
                      </h3>
                      {course.description ? (
                        <p className="line-clamp-2 text-sm font-semibold text-slate-500">
                          {course.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="flex justify-between text-xs font-bold text-slate-600">
                        <span>Tien do: {course.completedActivities}/{course.totalActivities} bai</span>
                        <span className="text-[#72bf44]">{course.progress}%</span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#72bf44] transition-all duration-500"
                          style={{ width: `${course.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-50 bg-slate-50/50 px-6 py-4 transition-colors group-hover:bg-[#e8f5e1]/20">
                    <div className="flex items-center gap-1 text-xs font-bold text-slate-500">
                      <BookOpen className="h-4 w-4 text-[#72bf44]" />
                      <span>{course.totalActivities} bai hoc</span>
                    </div>
                    <Link
                      href={`/courses/${course.id}`}
                      className="inline-flex items-center gap-1 rounded-2xl bg-[#72bf44] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#5ea338]"
                    >
                      Vao hoc <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-12 text-center shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
          <GraduationCap className="mx-auto h-12 w-12 text-slate-300" />
          <p className="mt-4 text-lg font-black text-slate-600">Chua co khoa hoc nao</p>
          <p className="mt-1 text-sm font-semibold text-slate-400">Ban chua duoc ghi danh vao khoa hoc nao.</p>
        </div>
      )}

      {/* Browse courses (teachers/admins see unenrolled courses) */}
      {browseCourses.length > 0 ? (
        <section className="space-y-5">
          <p className="text-sm font-black uppercase tracking-[0.24em] text-slate-400">
            Tat ca khoa hoc
          </p>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {browseCourses.map((course) => (
              <article
                key={course.id}
                className="overflow-hidden rounded-[2rem] border border-slate-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="p-6">
                  <h3 className="text-lg font-black text-slate-800">{course.title}</h3>
                  {course.description ? (
                    <p className="mt-2 line-clamp-2 text-sm text-slate-500">{course.description}</p>
                  ) : null}
                </div>
                <div className="border-t border-slate-50 px-6 py-4">
                  <form action={enrollAction}>
                    <input type="hidden" name="courseId" value={course.id} />
                    <button
                      type="submit"
                      className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-[#72bf44]"
                    >
                      Ghi danh
                    </button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
