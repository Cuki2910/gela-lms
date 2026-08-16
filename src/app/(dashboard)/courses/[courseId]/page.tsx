import React from "react";
import { AssignmentCreator } from '@/features/assignments/components/assignment-creator';
import { ActivityDeleteButton } from '@/features/courses/components/activity-delete-button';
import { SectionDeleteButton } from '@/features/courses/components/section-delete-button';
import { LessonCreator } from '@/features/lessons/components/lesson-creator';
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Circle, Plus, BookOpen, FileText, Trophy, UserPlus, Users } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { requireUser } from "@/server/auth/session";
import { getCourseWithSections, getEnrolledCourses, getTeacherCourseRoster } from "@/features/courses/queries";
import { requireCourseAccess } from '@/features/courses/access';
import { addSectionAction, addStudentToCourseAction, copySectionAction, moveSectionAction, setActivityAvailabilityAction, setActivityCompletionAction, setSectionVisibilityAction } from "@/features/courses/actions";
import { getCourseGroups } from '@/features/courses/groups';
import { createCourseAnnouncementAction, getCourseAnnouncements } from '@/features/courses/announcements';
import { formatDateTime, toDateTimeLocal } from '@/lib/date-time';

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
  if (act.type === "lesson") return `/lessons/${act.id}`;
  return null;
};

const activityTypeLabel = (type: string, locale: string) => {
  const isEnglish = locale.startsWith("en");
  const labels: Record<string, [string, string]> = {
    lesson: ["Bài học", "Lesson"],
    assignment: ["Bài tập", "Assignment"],
    quiz: ["Bài kiểm tra", "Quiz"],
  };
  const label = labels[type] ?? ["Hoạt động", "Activity"];
  return isEnglish ? label[1] : label[0];
};

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const user = await requireUser();
  await requireCourseAccess(user.id, courseId);
  const course = await getCourseWithSections(courseId, user.id);
  if (!course) notFound();

  const isAdmin = user.roleId === "admin";
  const isAssignedTeacher = user.roleId === "teacher" && course.viewerEnrollmentRole === "teacher";
  const canEdit = isAdmin || isAssignedTeacher;

  const totalActivities = course.sections.reduce((sum, s) => sum + s.totalCount, 0);
  const completedActivities = course.sections.reduce((sum, s) => sum + s.completedCount, 0);
  const progress = totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0;
  const allActivities = course.sections.flatMap((section) => section.activities);
  const [groupData, enrolledCourses, roster, announcements] = await Promise.all([
    canEdit ? getCourseGroups(courseId) : Promise.resolve(null),
    canEdit ? getEnrolledCourses(user.id) : Promise.resolve([]),
    canEdit ? getTeacherCourseRoster(user.id, courseId) : Promise.resolve([]),
    getCourseAnnouncements(courseId),
  ]);
  const editableCourses = enrolledCourses.filter((item) => item.enrollmentRole === 'teacher');

  const copy = user.locale.startsWith('en') ? {
    course: 'Course', attendance: 'Attendance', releaseGrades: 'Release grades', groups: 'Groups', activities: 'activities', learningPath: 'Learning path', progress: 'Progress', completed: 'Completed', announcements: 'Announcements', courseUpdates: 'Course updates', post: 'Post', noAnnouncements: 'No announcements yet.', title: 'Title', announcementBody: 'Message for course participants',
  } : {
    course: 'Khóa học', attendance: 'Điểm danh', releaseGrades: 'Công bố điểm', groups: 'Nhóm', activities: 'hoạt động', learningPath: 'Lộ trình học', progress: 'Tiến độ', completed: 'Hoàn thành', announcements: 'Thông báo', courseUpdates: 'Cập nhật khóa học', post: 'Đăng', noAnnouncements: 'Chưa có thông báo.', title: 'Tiêu đề', announcementBody: 'Nội dung gửi người tham gia khóa học',
  };

  const adminCopy = user.locale.startsWith('en') ? { description: 'Description' } : { description: 'Mô tả' };

  const controls = user.locale.startsWith('en') ? {
    hide: 'Hide', show: 'Show', copy: 'Copy', open: 'Open', availability: 'Availability', noPrerequisite: 'No prerequisite', noProfileCondition: 'No profile condition', role: 'Role', campus: 'Campus', userStatus: 'User status', saveAvailability: 'Save availability', automatic: 'Automatic', viewed: 'Viewed', manual: 'Manual', submission: 'Submission', passingScore: 'Passing score', participation: 'Participation', saveCompletion: 'Save completion', copySectionToCourse: 'Copy section to course', copySection: 'Copy section', copySectionHelp: 'Groups map by name; missing groups are created. Dates shift for activities and deadlines.', quiz: 'Quiz', assignment: 'Assignment', forum: 'Forum / discussion', survey: 'Survey / poll', allGroups: 'All groups', addResource: 'Add resource', page: 'Page', media: 'Video/audio embed', file: 'File link', folder: 'Folder', package: 'Package', newActivity: 'New activity title...', resourceTitle: 'Resource title', resourceUrl: 'https://? (required for URL/file/media/package)', resourceDescription: 'Page/folder description', newSection: 'New section title (e.g. Week 36 ? Lesson 1)...', minimumScore: 'Minimum score', profileValue: 'Profile value', passScore: 'Pass score',
  } : {
    hide: 'Ẩn', show: 'Hiện', copy: 'Sao chép', open: 'Mở', availability: 'Khả dụng', noPrerequisite: 'Không có điều kiện tiên quyết', noProfileCondition: 'Không có điều kiện hồ sơ', role: 'Vai trò', campus: 'Cơ sở', userStatus: 'Trạng thái người dùng', saveAvailability: 'Lưu khả dụng', automatic: 'Tự động', viewed: 'Đã xem', manual: 'Thủ công', submission: 'Nộp bài', passingScore: 'Điểm đạt', participation: 'Tham gia', saveCompletion: 'Lưu hoàn thành', copySectionToCourse: 'Sao chép phần sang khóa học', copySection: 'Sao chép phần', copySectionHelp: 'Nhóm được ghép theo tên; nhóm thiếu sẽ được tạo. Ngày hoạt động và hạn nộp được dịch chuyển.', quiz: 'Bài kiểm tra', assignment: 'Bài tập', forum: 'Diễn đàn / thảo luận', survey: 'Khảo sát / bình chọn', allGroups: 'Tất cả nhóm', addResource: 'Thêm tài nguyên', page: 'Trang', media: 'Nhúng video/âm thanh', file: 'Liên kết tệp', folder: 'Thư mục', package: 'Gói', newActivity: 'Tiêu đề hoạt động mới...', resourceTitle: 'Tiêu đề tài nguyên', resourceUrl: 'https://… (bắt buộc với URL/tệp/media/gói)', resourceDescription: 'Mô tả trang/thư mục', newSection: 'Tiêu đề phần mới (ví dụ: Tuần 36 — Bài 1)...', minimumScore: 'Điểm tối thiểu', profileValue: 'Giá trị hồ sơ', passScore: 'Điểm đạt',
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4">
        <Link
          href="/courses"
          className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm transition-all hover:bg-slate-100"
        >
          <ArrowLeft className="h-5 w-5 text-slate-600" />
        </Link>
        <div className="flex-1">
          <span className="text-xs font-black uppercase tracking-wider text-gela-green">{copy.course}</span>
          <h1 className="mt-1 text-3xl font-black leading-none text-slate-800">
            {course.title}
          </h1>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-3">
          <Link href={`/courses/${courseId}/attendance`} className='rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700'>{copy.attendance}</Link>
          {canEdit ? <Link href={`/courses/${courseId}/grade-release`} className='rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700'>{copy.releaseGrades}</Link> : null}
          {canEdit ? <Link href={`/courses/${courseId}/groups`} className='rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700'>{copy.groups}</Link> : null}
          {isAssignedTeacher ? <Link href={`/assignments?courseId=${courseId}`} className='rounded-xl bg-gela-green px-3 py-2 text-xs font-black text-white'>Assignments</Link> : null}
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-gela-green">
            {completedActivities}/{totalActivities} {copy.activities}
          </span>
          <span className="rounded-full bg-gela-gold/20 px-3 py-1 text-xs font-black text-amber-700">
            {progress}%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left: Sections & Activities */}
        <div className="space-y-6 lg:col-span-2">
          <h2 className="text-xl font-black text-slate-800">
            {copy.learningPath}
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
                      <CheckCircle2 className="h-6 w-6 fill-green-100 text-gela-green" />
                    ) : (
                      <Circle className="h-6 w-6 text-slate-300" />
                    )}
                  </div>
                  {canEdit ? <div className='flex gap-1'><form action={moveSectionAction}><input type='hidden' name='courseId' value={courseId} /><input type='hidden' name='sectionId' value={section.id} /><input type='hidden' name='direction' value='up' /><button className='rounded-lg border px-2 py-1 text-xs font-black'>↑</button></form><form action={moveSectionAction}><input type='hidden' name='courseId' value={courseId} /><input type='hidden' name='sectionId' value={section.id} /><input type='hidden' name='direction' value='down' /><button className='rounded-lg border px-2 py-1 text-xs font-black'>↓</button></form><form action={setSectionVisibilityAction}><input type='hidden' name='courseId' value={courseId} /><input type='hidden' name='sectionId' value={section.id} /><input type='hidden' name='visible' value={String(!section.visible)} /><button className='rounded-lg border px-2 py-1 text-xs font-black'>{section.visible ? controls.hide : controls.show}</button></form><form action={copySectionAction}><input type='hidden' name='courseId' value={courseId} /><input type='hidden' name='sectionId' value={section.id} /><button className='rounded-lg border px-2 py-1 text-xs font-black'>{controls.copy}</button></form></div> : null}
                </div>

                {canEdit ? <div className="-mt-1 mb-4 flex flex-wrap items-center justify-end gap-2"><AssignmentCreator compact courseId={courseId} sectionId={section.id} sectionTitle={section.title} groups={groupData?.groups ?? []} locale={user.locale} timezone={user.timezone} /><LessonCreator compact courseId={courseId} sectionId={section.id} sectionTitle={section.title} groups={groupData?.groups ?? []} locale={user.locale} />{section.totalCount === 0 && section.resources.length === 0 ? <SectionDeleteButton courseId={courseId} sectionId={section.id} locale={user.locale} /> : null}</div> : null}

                {/* Activities */}
                <div className="space-y-3">
                  {section.resources.map((resource) => <div key={resource.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3"><div><p className="text-sm font-black text-slate-800">{resource.title}</p><p className="text-xs font-bold uppercase text-slate-400">{resource.type}</p>{resource.content ? <p className="mt-1 text-xs text-slate-500">{resource.content}</p> : null}</div>{resource.url ? <a href={resource.url} target="_blank" rel="noreferrer" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-black text-slate-700">{controls.open}</a> : null}</div>)}
                  {section.activities.map((act) => {
                    const Icon = activityIcons[act.type] ?? BookOpen;
                    const href = activityHref(act);
                    return (
                      <React.Fragment key={act.id}>
                      <div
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
                          <div>
                            <span
                              className={`text-sm font-semibold transition-colors ${
                                act.completed
                                  ? "text-slate-500 line-through"
                                  : "text-slate-700 group-hover:text-gela-green"
                              }`}
                            >
                              {act.title}
                            </span>
                            <span className="mt-0.5 block text-[10px] font-black uppercase tracking-wide text-slate-400">{activityTypeLabel(act.type, user.locale)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {canEdit ? <ActivityDeleteButton activityId={act.id} activityType={act.type} locale={user.locale} /> : null}
                          {href ? <Link
                            href={href}
                            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                              act.completed
                                ? "bg-slate-100 text-slate-400 hover:bg-slate-200"
                                : "bg-gela-green text-white shadow-sm hover:bg-gela-green-dark"
                            }`}
                          >
                            {act.completed ? "Review" : "Start"}
                          </Link> : <span className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-400">Unavailable</span>}
                        </div>
                      </div>
                      {canEdit ? <details className='rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs'><summary className='cursor-pointer font-black text-slate-600'>{controls.availability}</summary><form action={setActivityAvailabilityAction} className='mt-2 grid gap-2 md:grid-cols-3'><input type='hidden' name='courseId' value={courseId} /><input type='hidden' name='activityId' value={act.id} /><input name='availableFrom' type='datetime-local' defaultValue={act.availableFrom ? toDateTimeLocal(act.availableFrom, user.timezone) : ''} className='rounded-lg border px-2 py-1' /><input name='availableUntil' type='datetime-local' defaultValue={act.availableUntil ? toDateTimeLocal(act.availableUntil, user.timezone) : ''} className='rounded-lg border px-2 py-1' /><select name='prerequisiteActivityId' defaultValue={act.prerequisiteActivityId ?? ''} className='rounded-lg border px-2 py-1'><option value=''>{controls.noPrerequisite}</option>{allActivities.filter((candidate) => candidate.id !== act.id).map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.title}</option>)}</select><input name='minimumScore' type='number' min='0' max='100' step='0.01' defaultValue={act.minimumScore ?? ''} placeholder='Minimum score' className='rounded-lg border px-2 py-1' /><select name='profileField' defaultValue={act.profileField ?? ''} className='rounded-lg border px-2 py-1'><option value=''>{controls.noProfileCondition}</option><option value='roleId'>{controls.role}</option><option value='campusId'>{controls.campus}</option><option value='status'>{controls.userStatus}</option></select><input name='profileValue' defaultValue={act.profileValue ?? ''} placeholder='Profile value' className='rounded-lg border px-2 py-1' /><button className='rounded-lg bg-slate-900 px-2 py-1 font-black text-white'>{controls.saveAvailability}</button></form></details> : null}
                      {canEdit ? <form action={setActivityCompletionAction} className='mt-2 flex flex-wrap gap-2 rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs'><input type='hidden' name='courseId' value={courseId} /><input type='hidden' name='activityId' value={act.id} /><select name='completionMode' defaultValue={act.completionMode ?? 'automatic'} className='rounded-lg border px-2 py-1'><option value='automatic'>{controls.automatic}</option><option value='view'>{controls.viewed}</option><option value='manual'>{controls.manual}</option><option value='submission'>{controls.submission}</option><option value='passing_score'>{controls.passingScore}</option><option value='participation'>{controls.participation}</option></select><input name='completionThreshold' type='number' min='0' max='100' step='0.01' defaultValue={act.completionThreshold ?? ''} placeholder='Pass score' className='w-24 rounded-lg border px-2 py-1' /><button className='rounded-lg border px-2 py-1 font-black'>{controls.saveCompletion}</button></form> : null}
                      </React.Fragment>
                    );
                  })}
                </div>

                {canEdit ? <details className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3"><summary className="cursor-pointer text-xs font-black text-slate-600">{controls.copySectionToCourse}</summary><form action={copySectionAction} className="mt-3 grid gap-2 md:grid-cols-3"><input type="hidden" name="courseId" value={courseId} /><input type="hidden" name="sectionId" value={section.id} /><select name="targetCourseId" defaultValue={courseId} className="rounded-lg border px-2 py-1 text-sm">{editableCourses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select><input name="dateShiftDays" type="number" min={-3650} max={3650} defaultValue={0} className="rounded-lg border px-2 py-1 text-sm" aria-label="Shift copied dates in days" /><button className="rounded-lg bg-slate-900 px-3 py-1 text-sm font-black text-white">{controls.copySection}</button></form><p className="mt-2 text-xs text-slate-500">{controls.copySectionHelp}</p></details> : null}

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
                className="h-12 flex-1 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15"
              />
              <button
                type="submit"
                className="flex h-12 items-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-black text-white transition hover:bg-gela-green"
              >
                <Plus className="h-4 w-4" />
                Add section
              </button>
            </form>
          ) : null}
        </div>

        {/* Right: Stats */}
        <div className="space-y-6">
          {canEdit ? <details className="group rounded-[2rem] border border-white/70 bg-white shadow-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-6"><div><p className="text-xs font-black uppercase tracking-wider text-gela-green">{user.locale.startsWith('en') ? 'Class list' : 'Danh sách lớp'}</p><h2 className="mt-1 text-xl font-black text-slate-800">{user.locale.startsWith('en') ? 'Students' : 'Học sinh'}</h2></div><div className="grid h-10 w-10 place-items-center rounded-2xl bg-[#e8f5e1] text-gela-green-dark transition-transform group-open:rotate-12"><Users className="h-5 w-5" /></div></summary>
            <div className="border-t border-slate-100 px-6 pb-6">
            <form action={addStudentToCourseAction} className="mt-4 flex gap-2"><input type="hidden" name="courseId" value={courseId} /><input name="email" type="email" required maxLength={254} placeholder={user.locale.startsWith('en') ? 'Student email' : 'Email học sinh'} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15" /><button className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gela-green px-3 py-2 text-xs font-black text-white transition hover:bg-gela-green-dark"><UserPlus className="h-4 w-4" />{user.locale.startsWith('en') ? 'Add' : 'Thêm'}</button></form>
            <div className="mt-4 space-y-2">{roster.length ? roster.slice(0, 8).map((student) => <div key={student.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5"><div className="min-w-0"><p className="truncate text-sm font-black text-slate-700">{student.name}</p><p className="truncate text-xs font-semibold text-slate-400">{student.studentCode || student.email}</p></div><span className="text-xs font-black text-gela-green-dark">{user.locale.startsWith('en') ? 'Active' : 'Đang học'}</span></div>) : <p className="rounded-xl bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-500">{user.locale.startsWith('en') ? 'No students yet.' : 'Chưa có học sinh trong lớp.'}</p>}</div>
            {roster.length > 8 ? <p className="mt-3 text-xs font-bold text-slate-400">+{roster.length - 8} {user.locale.startsWith('en') ? 'more students' : 'học sinh khác'}</p> : null}
            </div>
          </details> : null}
          <div className="rounded-[2rem] border border-white/70 bg-white p-6 shadow-xl shadow-emerald-950/5">
            <h3 className="border-b border-slate-50 pb-3 text-xl font-black text-slate-800">
              Progress 🏆
            </h3>
            <div className="mt-5 space-y-4">
              <div className="flex items-center gap-4 rounded-2xl bg-[#e8f5e1] p-4">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-sm">
                  <CheckCircle2 className="h-5 w-5 text-gela-green" />
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">{copy.completed}</span>
                  <span className="text-sm font-black text-slate-700">
                    {completedActivities} / {totalActivities} Activities
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-slate-500">{copy.progress}</span>
                  <span className="font-black text-gela-green">{progress}%</span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-white">
                  <div
                    className="h-full rounded-full bg-gela-green transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {course.description ? (
            <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-black uppercase tracking-wider text-slate-400">{adminCopy.description}</h3>
              <p className="text-sm font-semibold leading-6 text-slate-600">{course.description}</p>
            </div>
          ) : null}


        </div>
      </div>
      <section className="rounded-[2rem] border border-white/70 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-wider text-gela-green">{copy.announcements}</p><h2 className="mt-1 text-xl font-black text-slate-800">{copy.courseUpdates}</h2></div></div>
        {canEdit ? <form action={createCourseAnnouncementAction} className="mt-4 grid gap-3 md:grid-cols-[1fr_2fr_auto]"><input type="hidden" name="courseId" value={courseId} /><input name="title" required maxLength={160} placeholder={copy.title} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" /><input name="body" required maxLength={4000} placeholder={copy.announcementBody} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" /><button className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white">{copy.post}</button></form> : null}
        <div className="mt-5 space-y-3">{announcements.length ? announcements.map((announcement) => <article key={announcement.id} className="rounded-2xl bg-slate-50 p-4"><div className="flex justify-between gap-3"><h3 className="font-black text-slate-800">{announcement.title}</h3><time className="shrink-0 text-xs font-bold text-slate-400">{announcement.createdAt ? formatDateTime(announcement.createdAt, user.locale, user.timezone) : ''}</time></div><p className="mt-2 whitespace-pre-wrap text-sm font-semibold leading-6 text-slate-600">{announcement.body}</p></article>) : <p className="mt-5 text-sm font-semibold text-slate-500">{copy.noAnnouncements}</p>}</div>
      </section>
    </div>
  );
}
