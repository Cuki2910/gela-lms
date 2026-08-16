import Link from "next/link";
import { Calendar as CalendarIcon } from "lucide-react";

import CalendarView from "@/features/calendar/components/calendar-view";
import { getCalendarEventsForUser } from "@/features/calendar/queries";
import { getParentStudents } from "@/features/parent/queries";
import { requireUser } from "@/server/auth/session";

type CalendarPageProps = {
  searchParams: Promise<{ studentId?: string | string[] }>;
};

export default async function CalendarPage({ searchParams }: CalendarPageProps) {
  const user = await requireUser();
  const params = await searchParams;

  let calendarUserId = user.id;
  let title = user.roleId === "teacher" ? "Lịch dạy" : "Lịch học";
  let description = "Theo dõi lịch học trực tuyến, hạn nộp bài và sự kiện sắp tới.";
  let students: Awaited<ReturnType<typeof getParentStudents>> = [];
  let selectedStudentId: string | undefined;

  if (user.roleId === "parent") {
    const requestedStudentId = Array.isArray(params.studentId) ? params.studentId[0] : params.studentId;
    students = await getParentStudents(user.id);
    const selectedStudent = students.find((student) => student.id === requestedStudentId) ?? students[0];

    if (!selectedStudent) {
      return (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-black text-slate-900">Chưa liên kết học sinh</h1>
          <p className="mt-2 text-sm font-semibold text-slate-500">Vui lòng liên hệ GELA để kích hoạt tài khoản phụ huynh.</p>
        </div>
      );
    }

    calendarUserId = selectedStudent.id;
    selectedStudentId = selectedStudent.id;
    title = `Lịch học của ${selectedStudent.name}`;
    description = "Phụ huynh theo dõi lịch học, hạn nộp bài và sự kiện của học sinh.";
  }

  const events = await getCalendarEventsForUser(calendarUserId);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-extrabold text-gray-800">
            <CalendarIcon className="h-8 w-8 text-gela-green" />
            {title}
          </h1>
          <p className="mt-1 text-sm font-semibold text-gray-500">{description}</p>
        </div>

        {students.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            {students.map((student) => (
              <Link
                key={student.id}
                href={`/calendar?studentId=${student.id}`}
                className={`rounded-xl px-4 py-2 text-sm font-black transition ${
                  student.id === selectedStudentId ? "bg-gela-green text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                }`}
              >
                {student.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

          <CalendarView events={events} timezone={user.timezone} locale={user.locale} />
    </div>
  );
}
