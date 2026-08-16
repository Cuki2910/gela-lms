import React from "react";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  FileCheck2,
  Flame,
  GraduationCap,
  Inbox,
  Link2,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Users,
} from "lucide-react";

import { requireUser } from "@/server/auth/session";
import { getAdminDashboard, getParentDashboard, getTeacherDashboard } from "@/features/dashboard/role-queries";
import { getEnrolledCourses } from "@/features/courses/queries";
import { formatDateTime } from "@/lib/date-time";

const CARD_GRADIENTS = [
  "from-gela-green to-emerald-500",
  "from-gela-gold to-orange-400",
  "from-sky-400 to-blue-500",
  "from-rose-400 to-pink-500",
];

type StatCard = {
  label: string;
  value: React.ReactNode;
  Icon: LucideIcon;
};

function formatDate(value: Date | string | number | null | undefined, locale: string, timeZone: string) {
  if (!value) return "Chưa có";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Chưa có";
  return new Intl.DateTimeFormat(locale, { timeZone, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(date);
}

async function ParentHome({ parentId, selectedStudentId, locale, timeZone }: { parentId: string; selectedStudentId?: string; locale: string; timeZone: string }) {
  const dashboard = await getParentDashboard(parentId, selectedStudentId);
  const selected = dashboard.selectedStudent;
  const copy = locale === "en-US"
    ? {
        noStudentTitle: "No student linked",
        noStudentBody: "Contact GELA to activate the parent account.",
        portal: "Parent portal",
        title: "Learning progress for",
        intro: "Progress, grades, timetable, and teacher contact.",
        courses: "Courses",
        progress: "Avg. progress",
        graded: "Graded activities",
        upcoming: "Upcoming events",
        courseProgress: "Course progress",
        noCourses: "No courses yet.",
        grades: "Grades and feedback",
        noGrades: "No grades recorded yet.",
        events: "Upcoming events",
        noEvents: "No upcoming events.",
        contact: "Contact GELA",
        contactBody: "For learning-progress support, contact the GELA support team.",
      }
    : {
        noStudentTitle: "Chưa liên kết học sinh",
        noStudentBody: "Vui lòng liên hệ GELA để kích hoạt tài khoản phụ huynh.",
        portal: "Cổng phụ huynh",
        title: "Theo dõi học tập của",
        intro: "Tiến độ, điểm số, lịch học và kênh liên hệ giáo viên.",
        courses: "Khóa học",
        progress: "Tiến độ TB",
        graded: "Bài có điểm",
        upcoming: "Lịch sắp tới",
        courseProgress: "Tiến độ khóa học",
        noCourses: "Chưa có khóa học.",
        grades: "Điểm và nhận xét",
        noGrades: "Chưa có điểm được ghi nhận.",
        events: "Lịch sắp tới",
        noEvents: "Chưa có lịch mới.",
        contact: "Liên hệ GELA",
        contactBody: "Phụ huynh cần trao đổi về tình hình học tập vui lòng liên hệ bộ phận hỗ trợ GELA.",
      };

  if (!selected) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-black text-slate-900">{copy.noStudentTitle}</h1>
        <p className="mt-2 text-sm font-semibold text-slate-500">{copy.noStudentBody}</p>
      </div>
    );
  }

  const avgProgress = dashboard.courses.length > 0
    ? Math.round(dashboard.courses.reduce((sum, course) => sum + course.progress, 0) / dashboard.courses.length)
    : 0;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.2em] text-gela-green">{copy.portal}</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900">{copy.title} {selected.name}</h1>
            <p className="mt-2 text-sm font-semibold text-slate-500">{copy.intro}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {dashboard.students.map((student) => (
              <Link
                key={student.id}
                href={`/?studentId=${student.id}`}
                className={`rounded-xl px-4 py-2 text-sm font-black transition ${
                  student.id === selected.id ? "bg-gela-green text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {student.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {([
          { label: copy.courses, value: dashboard.courses.length, Icon: BookOpen },
          { label: copy.progress, value: `${avgProgress}%`, Icon: BarChart3 },
          { label: copy.graded, value: dashboard.grades.reduce((sum, grade) => sum + grade.items.length, 0), Icon: Trophy },
          { label: copy.upcoming, value: dashboard.events.length, Icon: CalendarDays },
        ] satisfies StatCard[]).map(({ label, value, Icon }) => (
          <div key={label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <Icon className="h-6 w-6 text-gela-green" />
            <p className="mt-4 text-3xl font-black text-slate-900">{value}</p>
            <p className="mt-1 text-sm font-bold text-slate-500">{label}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">{copy.courseProgress}</h2>
            <div className="mt-5 space-y-4">
              {dashboard.courses.map((course) => (
                <div key={course.id} className="rounded-xl bg-slate-50 p-4">
                  <div className="flex justify-between gap-3 text-sm font-black text-slate-800">
                    <span>{course.title}</span>
                    <span className="text-gela-green">{course.progress}%</span>
                  </div>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-white">
                    <div className="h-full rounded-full bg-gela-green" style={{ width: `${course.progress}%` }} />
                  </div>
                </div>
              ))}
              {dashboard.courses.length === 0 ? <p className="text-sm font-semibold text-slate-500">{copy.noCourses}</p> : null}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">{copy.grades}</h2>
            <div className="mt-5 space-y-4">
              {dashboard.grades.map((grade) => (
                <div key={grade.courseId} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-black text-slate-900">{grade.courseTitle}</p>
                    <span className="rounded-full bg-[#e8f5e1] px-3 py-1 text-sm font-black text-gela-green-dark">{grade.finalPercentage.toFixed(0)}%</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-500">{grade.performanceMessage}</p>
                </div>
              ))}
              {dashboard.grades.length === 0 ? <p className="text-sm font-semibold text-slate-500">{copy.noGrades}</p> : null}
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">{copy.events}</h2>
            <div className="mt-5 space-y-3">
              {dashboard.events.map((event) => (
                <div key={event.id} className="rounded-xl bg-slate-50 p-4">
                  <p className="font-black text-slate-900">{event.title}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-500">{formatDate(event.eventDate, locale, timeZone)}</p>
                </div>
              ))}
              {dashboard.events.length === 0 ? <p className="text-sm font-semibold text-slate-500">{copy.noEvents}</p> : null}
            </div>
          </div>

          <div className="rounded-2xl border border-gela-gold/50 bg-[#fff8cf] p-6">
            <h2 className="text-xl font-black text-slate-900">{copy.contact}</h2>
            <p className="mt-2 text-sm font-semibold text-slate-600">{copy.contactBody}</p>
            <div className="mt-5 rounded-xl bg-white/70 p-4 text-sm font-black text-slate-800">
              <p>028 3836 1663</p>
              <p className="mt-1 text-gela-green-dark">info@gela.edu.vn</p>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

async function TeacherHome({ teacherId, locale, timeZone }: { teacherId: string; locale: string; timeZone: string }) {
  const dashboard = await getTeacherDashboard(teacherId);
  const copy = locale === "en-US"
    ? {
        portal: "Teacher dashboard",
        title: "Teaching classes and actions",
        intro: "Focus on classes, submissions, and upcoming teaching events.",
        classes: "Teaching classes",
        students: "Students",
        activities: "Activities",
        pending: "Pending grading",
        myClasses: "My classes",
        viewAll: "View all",
        noClasses: "No assigned classes.",
        grade: "To grade",
        student: "Student",
        noPending: "No pending submissions.",
        schedule: "Upcoming teaching schedule",
        noEvents: "No teaching events yet.",
      }
    : {
        portal: "Trang giáo viên",
        title: "Lớp đang dạy và việc cần xử lý",
        intro: "Tập trung vào lớp học, bài nộp và lịch dạy gần nhất.",
        classes: "Lớp đang dạy",
        students: "Học sinh",
        activities: "Hoạt động",
        pending: "Chờ chấm",
        myClasses: "Lớp của tôi",
        viewAll: "Xem tất cả",
        noClasses: "Chưa được phân công lớp.",
        grade: "Bài cần chấm",
        student: "Học sinh",
        noPending: "Không có bài chờ chấm.",
        schedule: "Lịch dạy gần nhất",
        noEvents: "Chưa có lịch dạy.",
      };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <p className="text-sm font-black uppercase tracking-[0.2em] text-gela-green">{copy.portal}</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900">{copy.title}</h1>
        <p className="mt-2 text-sm font-semibold text-slate-500">{copy.intro}</p>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {([
          { label: copy.classes, value: dashboard.courses.length, Icon: BookOpen },
          { label: copy.students, value: dashboard.totalStudents, Icon: Users },
          { label: copy.activities, value: dashboard.totalActivities, Icon: GraduationCap },
          { label: copy.pending, value: dashboard.pendingSubmissions.length, Icon: FileCheck2 },
        ] satisfies StatCard[]).map(({ label, value, Icon }) => (
          <div key={label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <Icon className="h-6 w-6 text-gela-green" />
            <p className="mt-4 text-3xl font-black text-slate-900">{value}</p>
            <p className="mt-1 text-sm font-bold text-slate-500">{label}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black text-slate-900">{copy.myClasses}</h2>
            <Link href="/courses" className="text-sm font-black text-gela-green-dark">{copy.viewAll}</Link>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {dashboard.courses.map((course) => (
              <Link key={course.id} href={`/courses/${course.id}`} className="rounded-xl border border-slate-100 p-4 transition hover:border-gela-green hover:bg-[#f8fbf4]">
                <p className="font-black text-slate-900">{course.title}</p>
                <p className="mt-2 text-sm font-semibold text-slate-500">{course.studentCount} {copy.students.toLowerCase()} · {course.activityCount} {copy.activities.toLowerCase()}</p>
              </Link>
            ))}
            {dashboard.courses.length === 0 ? <p className="text-sm font-semibold text-slate-500">{copy.noClasses}</p> : null}
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">{copy.grade}</h2>
            <div className="mt-5 space-y-3">
              {dashboard.pendingSubmissions.map((submission) => (
                <div key={submission.id} className="rounded-xl bg-slate-50 p-4">
                  <p className="font-black text-slate-900">{submission.activityTitle}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-500">{submission.studentName ?? copy.student} · {submission.courseTitle}</p>
                </div>
              ))}
              {dashboard.pendingSubmissions.length === 0 ? <p className="text-sm font-semibold text-slate-500">{copy.noPending}</p> : null}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">{copy.schedule}</h2>
            <div className="mt-5 space-y-3">
              {dashboard.events.map((event) => (
                <div key={event.id} className="rounded-xl bg-slate-50 p-4">
                  <p className="font-black text-slate-900">{event.title}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-500">{formatDate(event.eventDate, locale, timeZone)}</p>
                </div>
              ))}
              {dashboard.events.length === 0 ? <p className="text-sm font-semibold text-slate-500">{copy.noEvents}</p> : null}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

async function AdminHome({ readonly, locale, timeZone }: { readonly: boolean; locale: string; timeZone: string }) {
  const dashboard = await getAdminDashboard();
  const copy = locale === "en-US"
    ? {
        manager: "Manager",
        admin: "Administrator",
        title: "Operations overview",
        readonly: "Read-only mode: creating, deleting, or changing permissions is unavailable.",
        intro: "Monitor users, courses, events, and parent links.",
        updated: "Updated",
        users: "Users",
        active: "Active",
        courses: "Courses",
        events: "Events",
        links: "Parent-student links",
        pending: "Pending grading",
        completed: "Completed",
        live: "Live classes",
        liveNow: "Live now",
        usersByRole: "Users by role",
        system: "System status",
        visibleCourses: "Visible courses",
        export: "Export CSV",
      }
    : {
        manager: "Quản lý",
        admin: "Quản trị",
        title: "Tổng quan vận hành",
        readonly: "Chế độ xem: không có quyền tạo, xóa hoặc đổi quyền.",
        intro: "Theo dõi người dùng, khóa học, lịch học và liên kết phụ huynh.",
        updated: "Cập nhật",
        users: "Người dùng",
        active: "Đang hoạt động",
        courses: "Khóa học",
        events: "Lịch học",
        links: "Liên kết PH-HS",
        pending: "Bài chờ chấm",
        completed: "Hoàn thành",
        live: "Lớp trực tuyến",
        liveNow: "Đang diễn ra",
        usersByRole: "Người dùng theo vai trò",
        system: "Trạng thái hệ thống",
        visibleCourses: "Khóa học hiển thị",
        export: "{copy.export}",
      };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <p className="text-sm font-black uppercase tracking-[0.2em] text-gela-green">{readonly ? copy.manager : copy.admin}</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900">{copy.title}</h1>
        <p className="mt-2 text-sm font-semibold text-slate-500">
          {readonly ? copy.readonly : copy.intro}
        </p>
        <p className='mt-2 text-xs font-bold text-slate-400'>{copy.updated} {formatDateTime(dashboard.updatedAt, locale, timeZone)}</p>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {([
          { label: copy.users, value: dashboard.totalUsers, Icon: Users },
          { label: copy.active, value: dashboard.activeUsers, Icon: CheckCircle2 },
          { label: copy.courses, value: dashboard.totalCourses, Icon: BookOpen },
          { label: copy.events, value: dashboard.totalEvents, Icon: CalendarDays },
          { label: copy.links, value: dashboard.totalParentLinks, Icon: Link2 },
          { label: copy.pending, value: dashboard.pendingSubmissions, Icon: FileCheck2 },
          { label: copy.completed, value: dashboard.totalCompletions, Icon: Trophy },
        ] satisfies StatCard[]).map(({ label, value, Icon }) => (
          <div key={label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <Icon className="h-6 w-6 text-gela-green" />
            <p className="mt-4 text-3xl font-black text-slate-900">{value}</p>
            <p className="mt-1 text-sm font-bold text-slate-500">{label}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><p className="text-sm font-bold text-slate-500">{copy.live}</p><p className="mt-2 text-3xl font-black text-slate-900">{dashboard.totalLiveClasses}</p></div>
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><p className="text-sm font-bold text-slate-500">{copy.liveNow}</p><p className="mt-2 text-3xl font-black text-slate-900">{dashboard.activeLiveClasses}</p></div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-black text-slate-900">{copy.usersByRole}</h2>
          <div className="mt-5 space-y-3">
            {dashboard.roles.map((role) => (
              <div key={role.role} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="font-bold text-slate-600">{role.role}</span>
                <span className="font-black text-slate-900">{role.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-black text-slate-900">{copy.system}</h2>
          <div className="mt-5 grid gap-3">
            <div className="rounded-xl bg-[#e8f5e1] p-4">
              <p className="text-sm font-bold text-slate-600">{copy.visibleCourses}</p>
              <p className="mt-1 text-2xl font-black text-slate-900">{dashboard.visibleCourses} / {dashboard.totalCourses}</p>
            </div>
            {dashboard.statuses.map((status) => (
              <div key={status.status} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="font-bold text-slate-600">{status.status}</span>
                <span className="font-black text-slate-900">{status.count}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <a href="/api/reports/admin-summary" className="inline-flex items-center gap-2 rounded-xl bg-gela-green px-5 py-3 text-sm font-black text-white">
          <Download className="h-4 w-4" />
          Xuất CSV
        </a>
        <Link href="/admin/users" className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-black text-white">
          <ShieldCheck className="h-4 w-4" />
          {copy.users}
        </Link>
        <Link href="/admin/links" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-black text-slate-700 ring-1 ring-slate-200">
          <Link2 className="h-4 w-4" />
          {copy.links}
        </Link>
      </div>
    </div>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ studentId?: string }>;
}) {
  const user = await requireUser();
  const { studentId } = await searchParams;

  const isEnglish = user.locale === "en-US";
  const studentCopy = isEnglish
    ? {
        fallbackName: "GELA student",
        greeting: "Hello",
        question: "what will you learn today?",
        intro: "Review lessons, take quizzes, track stars, and continue your GELA online journey.",
        continue: "Continue learning",
        weeklyPlan: "Weekly plan",
        student: "Student",
        year: "Year",
        grade: "Grade",
        gradeValue: "Grade 1",
        courses: "My courses",
        paths: "My learning paths",
        viewAll: "View all",
        emptyTitle: "No courses yet",
        emptyBody: "You are not enrolled in a course yet. Contact GELA to begin your learning journey.",
        explore: "Explore courses",
        courseFallback: "Course on GELA Online.",
        lessons: "lessons",
        completed: "completed",
        start: "Start learning",
        leaderboard: "Leaderboard",
        top: "Top 3 this week",
        stars: "125 stars",
        checklist: "Today checklist",
        today: [
          { icon: PlayCircle, title: "W35E1 Recap", meta: "Continue lesson", color: "text-gela-green" },
          { icon: Clock3, title: "Vocabulary quiz", meta: "Due tomorrow", color: "text-orange-500" },
          { icon: Star, title: "125 stars", meta: "Top 3 this week", color: "text-gela-gold" },
        ],
        checklistItems: ["Review Week 35 lesson", "Complete vocabulary quiz", "Check teacher feedback"],
      }
    : {
        fallbackName: "Học viên GELA",
        greeting: "Chào",
        question: "hôm nay bạn muốn học gì?",
        intro: "Ôn bài, làm bài kiểm tra, theo dõi sao và tiếp tục hành trình học trực tuyến cùng GELA.",
        continue: "Tiếp tục học",
        weeklyPlan: "Kế hoạch tuần",
        student: "Học viên",
        year: "Năm học",
        grade: "Khối",
        gradeValue: "Lớp 1",
        courses: "Khóa học của tôi",
        paths: "Lộ trình học tập",
        viewAll: "Xem tất cả",
        emptyTitle: "Chưa có khóa học nào",
        emptyBody: "Bạn chưa được đăng ký vào khóa học nào. Hãy liên hệ GELA để bắt đầu hành trình học tập nhé!",
        explore: "Khám phá khóa học",
        courseFallback: "Khóa học trên hệ thống GELA Online.",
        lessons: "bài học",
        completed: "hoàn thành",
        start: "Bắt đầu học",
        leaderboard: "Bảng xếp hạng",
        top: "Top 3 tuần này",
        stars: "125 sao",
        checklist: "Danh sách hôm nay",
        today: [
          { icon: PlayCircle, title: "Ôn tập W35E1", meta: "Tiếp tục bài học", color: "text-gela-green" },
          { icon: Clock3, title: "Kiểm tra từ vựng", meta: "Hạn ngày mai", color: "text-orange-500" },
          { icon: Star, title: "125 sao", meta: "Top 3 tuần này", color: "text-gela-gold" },
        ],
        checklistItems: ["Ôn bài tuần 35", "Hoàn thành bài kiểm tra từ vựng", "Xem phản hồi của giáo viên"],
      };

  if (user.roleId === "parent") {
    return <ParentHome parentId={user.id} selectedStudentId={studentId} locale={user.locale} timeZone={user.timezone} />;
  }

  if (user.roleId === "teacher") {
    return <TeacherHome teacherId={user.id} locale={user.locale} timeZone={user.timezone} />;
  }

  if (user.roleId === "admin" || user.roleId === "manager") {
    return <AdminHome readonly={user.roleId === "manager"} locale={user.locale} timeZone={user.timezone} />;
  }

  const enrolledCourses = await getEnrolledCourses(user.id);
  const displayName = user?.name ?? user?.email ?? studentCopy.fallbackName;
  const firstName = displayName.split(/\s+/).pop() ?? displayName;
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "GU";
  const today = studentCopy.today;

  return (
    <div className="space-y-8">
      <section className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-gela-green via-emerald-500 to-[#3f9d38] p-6 text-white shadow-2xl shadow-gela-green/25 md:p-9">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute bottom-0 right-8 hidden h-56 w-56 rounded-[3rem] bg-gela-gold/90 shadow-2xl shadow-yellow-900/10 md:block rotate-6" />
          <div className="absolute bottom-10 right-16 hidden md:block">
            <div className="relative grid h-36 w-36 place-items-center rounded-[2rem] bg-white text-slate-900 shadow-xl">
              <GraduationCap className="h-16 w-16 text-gela-green" />
              <div className="absolute -right-4 -top-4 grid h-12 w-12 place-items-center rounded-2xl bg-gela-gold text-xl shadow-lg">*</div>
              <div className="absolute -bottom-4 -left-4 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-xl font-black shadow-lg">A+</div>
            </div>
          </div>

          <div className="relative z-10 max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/18 px-4 py-2 text-sm font-black shadow-inner ring-1 ring-white/25 backdrop-blur">
              <Sparkles className="h-4 w-4 fill-gela-gold text-gela-gold" />
              Your Bridge to International Success
            </div>
            <div className="space-y-3">
              <h1 className="text-4xl font-black leading-tight tracking-tight md:text-6xl">
                {studentCopy.greeting} {firstName},
                <span className="block text-gela-gold">what will you learn today?</span>
              </h1>
              <p className="max-w-xl text-base font-semibold leading-7 text-white/85 md:text-lg">
                Review lessons, take quizzes, track stars, and continue your GELA online journey.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/courses" className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-[#3f9d38] shadow-xl shadow-emerald-950/10 transition hover:-translate-y-1">
                {studentCopy.continue} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/calendar" className="inline-flex items-center gap-2 rounded-2xl bg-white/16 px-5 py-3 text-sm font-black text-white ring-1 ring-white/25 backdrop-blur transition hover:-translate-y-1 hover:bg-white/24">
                {studentCopy.weeklyPlan} <CalendarDays className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        <aside className="rounded-[2.5rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-gela-green">{studentCopy.student}</p>
              <h2 className="mt-1 text-2xl font-black text-slate-900">{displayName}</h2>
            </div>
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gela-gold text-lg font-black shadow-lg shadow-yellow-500/20">{initials}</div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            {[
              [studentCopy.year, "2025-2026"],
              [studentCopy.grade, studentCopy.gradeValue],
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
              <p className="text-sm font-black uppercase tracking-[0.24em] text-gela-green">{studentCopy.courses}</p>
              <h2 className="mt-1 text-3xl font-black tracking-tight text-slate-900">{studentCopy.paths}</h2>
            </div>
            <Link href="/courses" className="hidden items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-black text-white shadow-lg transition hover:-translate-y-1 md:inline-flex">
              {studentCopy.viewAll} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {enrolledCourses.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[2rem] border border-dashed border-slate-300 bg-slate-50/50 px-8 py-16 text-center">
              <Inbox className="h-12 w-12 text-slate-300" />
              <h3 className="mt-4 text-lg font-black text-slate-700">{studentCopy.emptyTitle}</h3>
              <p className="mt-2 max-w-sm text-sm font-semibold text-slate-500">{studentCopy.emptyBody}</p>
              <Link href="/courses" className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-gela-green px-5 py-3 text-sm font-black text-white shadow-lg transition hover:-translate-y-1">
                {studentCopy.explore} <ArrowRight className="h-4 w-4" />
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
                  <p className="text-sm font-semibold leading-6 text-slate-500">{course.description || studentCopy.courseFallback}</p>
                  <div className="flex items-center gap-4">
                    <div className="relative grid h-20 w-20 place-items-center rounded-full bg-slate-100">
                      <div className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(#72bf44 ${course.progress * 3.6}deg, #e2e8f0 0deg)` }} />
                      <div className="relative grid h-14 w-14 place-items-center rounded-full bg-white text-sm font-black text-slate-900">{course.progress}%</div>
                    </div>
                    <div className="grid flex-1 grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-emerald-50 p-3">
                        <BookOpen className="h-4 w-4 text-gela-green" />
                        <p className="mt-1 text-lg font-black text-slate-900">{course.totalActivities}</p>
                        <p className="text-[11px] font-bold text-slate-500">{studentCopy.lessons}</p>
                      </div>
                      <div className="rounded-2xl bg-yellow-50 p-3">
                        <Trophy className="h-4 w-4 text-yellow-500" />
                        <p className="mt-1 text-lg font-black text-slate-900">{course.completedActivities}</p>
                        <p className="text-[11px] font-bold text-slate-500">{studentCopy.completed}</p>
                      </div>
                    </div>
                  </div>
                  <Link href={`/courses/${course.id}`} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:-translate-y-0.5 hover:bg-gela-green">
                    {studentCopy.start} <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
          )}
        </div>

        <aside className="space-y-5">
          <div className="rounded-[2rem] bg-gradient-to-br from-gela-gold to-amber-300 p-6 shadow-xl shadow-yellow-500/15">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.18em] text-slate-700/70">{studentCopy.leaderboard}</p>
                <h3 className="mt-1 text-2xl font-black text-slate-900">{studentCopy.top}</h3>
              </div>
              <Trophy className="h-12 w-12 text-white drop-shadow" />
            </div>
            <div className="mt-5 rounded-3xl bg-white/55 p-4 backdrop-blur">
              <div className="flex items-center justify-between text-sm font-black text-slate-800">
                <span>{displayName}</span>
                <span>{studentCopy.stars}</span>
              </div>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/70">
                <div className="h-full w-3/4 rounded-full bg-gela-green" />
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-900">{studentCopy.checklist}</h3>
              <Flame className="h-6 w-6 text-orange-500" />
            </div>
            <div className="mt-5 space-y-3">
              {studentCopy.checklistItems.map((item, index) => (
                <div key={item} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                  <CheckCircle2 className={`h-5 w-5 ${index === 0 ? "text-gela-green" : "text-slate-300"}`} />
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
