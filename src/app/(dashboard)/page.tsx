import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Flame,
  GraduationCap,
  Inbox,
  PlayCircle,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";

import { requireUser } from "@/server/auth/session";
import { getEnrolledCourses } from "@/features/courses/queries";

const CARD_GRADIENTS = [
  "from-[#72bf44] to-emerald-500",
  "from-[#ffd101] to-orange-400",
  "from-sky-400 to-blue-500",
  "from-rose-400 to-pink-500",
];

const today = [
  { icon: PlayCircle, title: "W35E1 Recap", meta: "Continue lesson", color: "text-[#72bf44]" },
  { icon: Clock3, title: "Vocabulary quiz", meta: "Due tomorrow", color: "text-orange-500" },
  { icon: Star, title: "125 stars", meta: "Top 3 this week", color: "text-[#ffd101]" },
];

export default async function DashboardPage() {
  const user = await requireUser();
  const enrolledCourses = await getEnrolledCourses(user.id);
  const displayName = user?.name ?? user?.email ?? "GELA student";
  const firstName = displayName.split(/\s+/).pop() ?? displayName;
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "GU";

  return (
    <div className="space-y-8">
      <section className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#72bf44] via-emerald-500 to-[#3f9d38] p-6 text-white shadow-2xl shadow-[#72bf44]/25 md:p-9">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute bottom-0 right-8 hidden h-56 w-56 rounded-[3rem] bg-[#ffd101]/90 shadow-2xl shadow-yellow-900/10 md:block rotate-6" />
          <div className="absolute bottom-10 right-16 hidden md:block">
            <div className="relative grid h-36 w-36 place-items-center rounded-[2rem] bg-white text-slate-900 shadow-xl">
              <GraduationCap className="h-16 w-16 text-[#72bf44]" />
              <div className="absolute -right-4 -top-4 grid h-12 w-12 place-items-center rounded-2xl bg-[#ffd101] text-xl shadow-lg">*</div>
              <div className="absolute -bottom-4 -left-4 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-xl font-black shadow-lg">A+</div>
            </div>
          </div>

          <div className="relative z-10 max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/18 px-4 py-2 text-sm font-black shadow-inner ring-1 ring-white/25 backdrop-blur">
              <Sparkles className="h-4 w-4 fill-[#ffd101] text-[#ffd101]" />
              Your Bridge to International Success
            </div>
            <div className="space-y-3">
              <h1 className="text-4xl font-black leading-tight tracking-tight md:text-6xl">
                Hello {firstName},
                <span className="block text-[#ffd101]">what will you learn today?</span>
              </h1>
              <p className="max-w-xl text-base font-semibold leading-7 text-white/85 md:text-lg">
                Review lessons, take quizzes, track stars, and continue your GELA online journey.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-[#3f9d38] shadow-xl shadow-emerald-950/10 transition hover:-translate-y-1">
                Continue learning <ArrowRight className="h-4 w-4" />
              </button>
              <button className="inline-flex items-center gap-2 rounded-2xl bg-white/16 px-5 py-3 text-sm font-black text-white ring-1 ring-white/25 backdrop-blur transition hover:-translate-y-1 hover:bg-white/24">
                Weekly plan <CalendarDays className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <aside className="rounded-[2.5rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#72bf44]">Student</p>
              <h2 className="mt-1 text-2xl font-black text-slate-900">{displayName}</h2>
            </div>
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#ffd101] text-lg font-black shadow-lg shadow-yellow-500/20">{initials}</div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            {[
              ["Year", "2025-2026"],
              ["Grade", "Grade 1"],
            ].map(([label, value]) => (
              <button key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm transition hover:-translate-y-0.5">
                <span>
                  <span className="block text-[11px] font-black uppercase text-slate-400">{label}</span>
                  <span className="block text-sm font-black text-slate-800">{value}</span>
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-3">
            {today.map((item) => (
              <div key={item.title} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-white shadow-sm">
                  <item.icon className={`h-5 w-5 ${item.color}`} />
                </div>
                <div>
                  <p className="text-sm font-black text-slate-800">{item.title}</p>
                  <p className="text-xs font-semibold text-slate-500">{item.meta}</p>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.24em] text-[#72bf44]">My courses</p>
              <h2 className="mt-1 text-3xl font-black tracking-tight text-slate-900">My learning paths</h2>
            </div>
            <Link href="/courses" className="hidden items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-black text-white shadow-lg transition hover:-translate-y-1 md:inline-flex">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {enrolledCourses.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[2rem] border border-dashed border-slate-300 bg-slate-50/50 px-8 py-16 text-center">
              <Inbox className="h-12 w-12 text-slate-300" />
              <h3 className="mt-4 text-lg font-black text-slate-700">Chưa có khóa học nào</h3>
              <p className="mt-2 max-w-sm text-sm font-semibold text-slate-500">Bé chưa được đăng ký vào khóa học nào. Hãy liên hệ GELA để bắt đầu hành trình học tập nhé!</p>
              <Link href="/courses" className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#72bf44] px-5 py-3 text-sm font-black text-white shadow-lg transition hover:-translate-y-1">
                Khám phá khóa học <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {enrolledCourses.map((course, idx) => (
              <article key={course.id} className="group overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-xl shadow-emerald-950/5 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-emerald-950/10">
                <div className={`relative h-36 bg-gradient-to-br ${CARD_GRADIENTS[idx % CARD_GRADIENTS.length]} p-5 text-white`}>
                  <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/20" />
                  <div className="relative flex items-start justify-between">
                    <div>
                      <p className="text-sm font-black text-white/75">GELA Online</p>
                      <h3 className="mt-1 text-3xl font-black tracking-tight">{course.title}</h3>
                    </div>
                    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/90 shadow-lg backdrop-blur">
                      <Image src="/images/gela-logo.png" alt="GELA" width={42} height={24} className="h-auto w-auto" />
                    </div>
                  </div>
                </div>

                <div className="space-y-5 p-5">
                  <p className="text-sm font-semibold leading-6 text-slate-500">{course.description || "Khóa học trên hệ thống GELA Online."}</p>
                  <div className="flex items-center gap-4">
                    <div className="relative grid h-20 w-20 place-items-center rounded-full bg-slate-100">
                      <div className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(#72bf44 ${course.progress * 3.6}deg, #e2e8f0 0deg)` }} />
                      <div className="relative grid h-14 w-14 place-items-center rounded-full bg-white text-sm font-black text-slate-900">{course.progress}%</div>
                    </div>
                    <div className="grid flex-1 grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-emerald-50 p-3">
                        <BookOpen className="h-4 w-4 text-[#72bf44]" />
                        <p className="mt-1 text-lg font-black text-slate-900">{course.totalActivities}</p>
                        <p className="text-[11px] font-bold text-slate-500">bài học</p>
                      </div>
                      <div className="rounded-2xl bg-yellow-50 p-3">
                        <Trophy className="h-4 w-4 text-yellow-500" />
                        <p className="mt-1 text-lg font-black text-slate-900">{course.completedActivities}</p>
                        <p className="text-[11px] font-bold text-slate-500">hoàn thành</p>
                      </div>
                    </div>
                  </div>
                  <Link href={`/courses/${course.id}`} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:-translate-y-0.5 hover:bg-[#72bf44]">
                    Start learning <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
          )}
        </div>

        <aside className="space-y-5">
          <div className="rounded-[2rem] bg-gradient-to-br from-[#ffd101] to-amber-300 p-6 shadow-xl shadow-yellow-500/15">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.18em] text-slate-700/70">Leaderboard</p>
                <h3 className="mt-1 text-2xl font-black text-slate-900">Top 3 this week</h3>
              </div>
              <Trophy className="h-12 w-12 text-white drop-shadow" />
            </div>
            <div className="mt-5 rounded-3xl bg-white/55 p-4 backdrop-blur">
              <div className="flex items-center justify-between text-sm font-black text-slate-800">
                <span>{displayName}</span>
                <span>125 stars</span>
              </div>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/70">
                <div className="h-full w-3/4 rounded-full bg-[#72bf44]" />
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-900">Today checklist</h3>
              <Flame className="h-6 w-6 text-orange-500" />
            </div>
            <div className="mt-5 space-y-3">
              {[
                "Review Week 35 lesson",
                "Complete vocabulary quiz",
                "Check teacher feedback",
              ].map((item, index) => (
                <div key={item} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                  <CheckCircle2 className={`h-5 w-5 ${index === 0 ? "text-[#72bf44]" : "text-slate-300"}`} />
                  <span className="text-sm font-bold text-slate-700">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
