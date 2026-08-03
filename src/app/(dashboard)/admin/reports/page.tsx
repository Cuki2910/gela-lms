import { getAllCourses } from "@/features/courses/queries";
import { requireCapability } from "@/server/auth/authorization";
import { requireUser } from "@/server/auth/session";

const reportKeys = ["summary", "courseUsers", "submissions", "attempts", "completion", "grades", "attendance", "virtual"] as const;
const reportPaths = ["/api/reports/admin-summary", "/api/reports/course-users", "/api/reports/submissions", "/api/reports/quiz-attempts", "/api/reports/completion", "/api/reports/grades", "/api/reports/attendance", "/api/reports/virtual-classes"];

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<{ courseId?: string }> }) {
  await requireCapability("report.read");
  const [user, courses, { courseId }] = await Promise.all([requireUser(), getAllCourses(), searchParams]);
  const isEnglish = user.locale.startsWith("en");
  const copy = isEnglish
    ? { title: "Reports", intro: "CSV, XLSX, PDF. ISO/UTC timestamps in exports.", all: "All courses", filter: "Apply filter", summary: "Admin summary", courseUsers: "Course users", submissions: "Submissions", attempts: "Quiz attempts", completion: "Completion progress", grades: "Grade distribution", attendance: "Attendance", virtual: "Virtual classes" }
    : { title: "Báo cáo", intro: "CSV, XLSX, PDF. Dấu thời gian ISO/UTC trong tệp xuất.", all: "Tất cả khóa học", filter: "Áp dụng bộ lọc", summary: "Tổng quan quản trị", courseUsers: "Người dùng khóa học", submissions: "Bài nộp", attempts: "Lượt làm quiz", completion: "Tiến độ hoàn thành", grades: "Phân bố điểm", attendance: "Điểm danh", virtual: "Lớp trực tuyến" };
  const filter = courseId ? `courseId=${encodeURIComponent(courseId)}&` : "";
  return <div className="space-y-6"><div><h1 className="text-3xl font-black">{copy.title}</h1><p className="text-sm text-slate-500">{copy.intro}</p></div><form className="flex gap-2 rounded-2xl bg-white p-5 shadow"><select name="courseId" defaultValue={courseId ?? ""} className="rounded-xl border px-3 py-2"><option value="">{copy.all}</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select><button className="rounded-xl border px-4 py-2 font-black">{copy.filter}</button></form><div className="grid gap-4 md:grid-cols-2">{reportKeys.map((key, index) => <section key={key} className="rounded-2xl bg-white p-5 shadow"><h2 className="font-black">{copy[key]}</h2><div className="mt-4 flex gap-2"><a href={`${reportPaths[index]}?${filter}format=csv`} className="rounded-xl border px-3 py-2 text-sm font-black">CSV</a><a href={`${reportPaths[index]}?${filter}format=xlsx`} className="rounded-xl border px-3 py-2 text-sm font-black">XLSX</a><a href={`${reportPaths[index]}?${filter}format=pdf`} className="rounded-xl border px-3 py-2 text-sm font-black">PDF</a></div></section>)}</div></div>;
}