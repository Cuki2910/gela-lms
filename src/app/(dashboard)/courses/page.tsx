import React from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, GraduationCap, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";

import { requireUser } from "@/server/auth/session";
import { getEnrolledCourses, getAllCourses } from "@/features/courses/queries";
import { archiveCourseAction, enrollAction, restoreCourseAction } from "@/features/courses/actions";
import { DeleteArchivedCourseForm } from '@/features/courses/delete-archived-course-form';
import { ConfirmSubmitButton } from '@/components/shared/confirm-submit-button';

export const metadata: Metadata = {
  title: "Courses | GELA online",
};

export default async function CoursesPage() {
  const user = await requireUser();
  const isEnglish = user.locale === 'en-US';
  const copy = isEnglish ? {
    title: 'My classes', intro: 'Choose a course below to start learning and completing activities.', create: 'Create course', mine: 'My courses', teacher: 'Teacher', student: 'Student', progress: 'Progress', activities: 'activities', enter: 'Enter', emptyTitle: 'No courses yet', emptyBody: 'You are not enrolled in any courses yet.', all: 'All courses', enroll: 'Enroll', view: 'View course', archived: 'Archived courses', restore: 'Restore', retention: 'Course retention', archive: 'Archive', archiveConfirm: 'Archive this course? Students will lose access until it is restored.', archivePending: 'Archiving...',
  } : {
    title: 'Lớp học của tôi', intro: 'Chọn khóa học bên dưới để bắt đầu học và hoàn thành hoạt động.', create: 'Tạo khóa học', mine: 'Khóa học của tôi', teacher: 'Giáo viên', student: 'Học viên', progress: 'Tiến độ', activities: 'hoạt động', enter: 'Vào học', emptyTitle: 'Chưa có khóa học', emptyBody: 'Bạn chưa được ghi danh vào khóa học nào.', all: 'Tất cả khóa học', enroll: 'Ghi danh', view: 'Xem khóa học', archived: 'Khóa học đã lưu trữ', restore: 'Khôi phục', retention: 'Lưu trữ khóa học', archive: 'Lưu trữ', archiveConfirm: 'Lưu trữ khóa học này? Học sinh sẽ mất quyền truy cập cho đến khi khôi phục.', archivePending: 'Đang lưu trữ...',
  };
  const canCreateCourse = user.roleId === "teacher" || user.roleId === "admin";
  const canBrowseAllCourses = canCreateCourse || user.roleId === "manager";
  const canSelfEnroll = user.roleId === "student";
  const enrolledCourses = await getEnrolledCourses(user.id);
  const allCourses = canBrowseAllCourses ? await getAllCourses() : [];

  // Courses not enrolled in (for browsing)
  const enrolledIds = new Set(enrolledCourses.map((c) => c?.id));
  const browseCourses = allCourses.filter((c) => !enrolledIds.has(c.id) && c.visible);
  const archivedCourses = user.roleId === 'admin' ? allCourses.filter((course) => course.archivedAt) : [];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-black tracking-tight text-slate-900">
            <GraduationCap className="h-8 w-8 text-gela-green" />
            {copy.title}
          </h1>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            {copy.intro}
          </p>
        </div>
        {canCreateCourse ? (
          <Link
            href="/courses/new"
            className="inline-flex items-center gap-2 rounded-2xl bg-gela-green px-5 py-3 text-sm font-black text-white shadow-lg shadow-gela-green/20 transition hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" />
            {copy.create}
          </Link>
        ) : null}
      </div>

      {/* Enrolled courses */}
      {enrolledCourses.length > 0 ? (
        <section className="space-y-5">
          <p className="text-sm font-black uppercase tracking-[0.24em] text-gela-green">
            {copy.mine}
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
                    <span className="absolute right-4 top-4 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-gela-green-dark backdrop-blur-md">
                      {course.enrollmentRole === "teacher" ? copy.teacher : copy.student}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between space-y-4 p-6">
                    <div className="space-y-2">
                      <h3 className="text-xl font-black leading-tight text-slate-800 transition-colors group-hover:text-gela-green">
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
                        <span>{copy.progress}: {course.completedActivities}/{course.totalActivities} {copy.activities}</span>
                        <span className="text-gela-green">{course.progress}%</span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gela-green transition-all duration-500"
                          style={{ width: `${course.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-50 bg-slate-50/50 px-6 py-4 transition-colors group-hover:bg-[#e8f5e1]/20">
                    <div className="flex items-center gap-1 text-xs font-bold text-slate-500">
                      <BookOpen className="h-4 w-4 text-gela-green" />
                      <span>{course.totalActivities} {copy.activities}</span>
                    </div>
                    <Link
                      href={`/courses/${course.id}`}
                      className="inline-flex items-center gap-1 rounded-2xl bg-gela-green px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-gela-green-dark"
                    >
                      {copy.enter} <ChevronRight className="h-4 w-4" />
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
          <p className="mt-4 text-lg font-black text-slate-600">{copy.emptyTitle}</p>
          <p className="mt-1 text-sm font-semibold text-slate-400">{copy.emptyBody}</p>
        </div>
      )}

      {/* Browse courses (teachers/admins see unenrolled courses) */}
      {browseCourses.length > 0 ? (
        <section className="space-y-5">
          <p className="text-sm font-black uppercase tracking-[0.24em] text-slate-400">
            {copy.all}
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
                  {canSelfEnroll ? (
                    <form action={enrollAction}>
                      <input type="hidden" name="courseId" value={course.id} />
                      <button
                        type="submit"
                        className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-gela-green"
                      >
                        {copy.enroll}
                      </button>
                    </form>
                  ) : (
                    <Link href={`/courses/${course.id}`} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-gela-green">
                      Xem khóa học
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {archivedCourses.length > 0 ? <section className='space-y-3'><p className='text-sm font-black uppercase tracking-[0.24em] text-amber-700'>{copy.archived}</p>{archivedCourses.map((course) => <div key={course.id} className='flex flex-col gap-3 rounded-2xl bg-amber-50 p-4 lg:flex-row lg:items-center lg:justify-between'><span className='font-black text-slate-800'>{course.title}</span><div className='flex flex-wrap items-center gap-2'><form action={restoreCourseAction}><input type='hidden' name='courseId' value={course.id} /><button className='rounded-xl bg-slate-900 px-3 py-2 text-sm font-black text-white'>{copy.restore}</button></form><DeleteArchivedCourseForm courseId={course.id} title={course.title} locale={user.locale} /></div></div>)}</section> : null}
      {user.roleId === 'admin' ? <section className='space-y-3'><p className='text-sm font-black uppercase tracking-[0.24em] text-slate-500'>{copy.retention}</p>{allCourses.filter((course) => !course.archivedAt).map((course) => <div key={course.id} className='flex items-center justify-between rounded-2xl bg-white p-4 shadow'><span className='font-black text-slate-800'>{course.title}</span><form action={archiveCourseAction}><input type='hidden' name='courseId' value={course.id} /><ConfirmSubmitButton confirmMessage={copy.archiveConfirm} pendingLabel={copy.archivePending} className='rounded-xl border border-red-200 px-3 py-2 text-sm font-black text-red-700'>{copy.archive}</ConfirmSubmitButton></form></div>)}</section> : null}
    </div>
  );
}
