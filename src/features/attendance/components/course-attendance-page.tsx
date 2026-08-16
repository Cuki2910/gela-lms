import Link from "next/link";

import { saveAttendanceAction } from "@/features/attendance/actions";
import { requireCourseAccess } from "@/features/courses/access";
import { getEnrollment } from "@/features/courses/queries";
import { toDateTimeLocal } from "@/lib/date-time";
import { requireUser } from "@/server/auth/session";

import { getActiveCourseStudents, getAttendanceSheet, getStudentCourseAttendance } from "../queries";
import { attendanceDateSchema } from "../validators";

const statuses = ["present", "absent", "late", "excused", "leave", "other"] as const;

type AttendanceCopy = {
  attendance: string;
  back: string;
  view: string;
  myAttendance: string;
  noneRecorded: string;
  date: string;
  status: string;
  sheet: string;
  sheetBody: string;
  noneEnrolled: string;
  student: string;
  saveDraft: string;
  confirm: string;
  statusLabels: Record<(typeof statuses)[number] | "draft" | "confirmed", string>;
};

function today(timeZone: string) {
  return toDateTimeLocal(new Date(), timeZone).slice(0, 10);
}

function statusLabel(copy: AttendanceCopy, status: string) {
  return copy.statusLabels[status as keyof AttendanceCopy["statusLabels"]] ?? status;
}

function getCopy(locale: string): AttendanceCopy {
  return locale.startsWith("en")
    ? {
        attendance: "Attendance",
        back: "Back to course",
        view: "View",
        myAttendance: "My attendance",
        noneRecorded: "No attendance recorded yet.",
        date: "Date",
        status: "Status",
        sheet: "Attendance sheet",
        sheetBody: "Save a draft or confirm attendance for this course.",
        noneEnrolled: "No active students enrolled.",
        student: "Student",
        saveDraft: "Save draft",
        confirm: "Confirm attendance",
        statusLabels: { present: "Present", absent: "Absent", late: "Late", excused: "Excused", leave: "Leave", other: "Other", draft: "Draft", confirmed: "Confirmed" },
      }
    : {
        attendance: "Điểm danh",
        back: "Quay lại khóa học",
        view: "Xem",
        myAttendance: "Điểm danh của tôi",
        noneRecorded: "Chưa có điểm danh được ghi nhận.",
        date: "Ngày",
        status: "Trạng thái",
        sheet: "Bảng điểm danh",
        sheetBody: "Lưu nháp hoặc xác nhận điểm danh cho khóa học này.",
        noneEnrolled: "Không có học sinh đang học.",
        student: "Học sinh",
        saveDraft: "Lưu nháp",
        confirm: "Xác nhận điểm danh",
        statusLabels: { present: "Có mặt", absent: "Vắng", late: "Đi muộn", excused: "Có phép", leave: "Nghỉ", other: "Khác", draft: "Nháp", confirmed: "Đã xác nhận" },
      };
}

export async function CourseAttendancePage({ courseId, date }: { courseId: string; date?: string }) {
  const user = await requireUser();
  const copy = getCopy(user.locale);
  const attendanceDate = attendanceDateSchema.safeParse(date).data ?? today(user.timezone);
  await requireCourseAccess(user.id, courseId);
  const enrollment = await getEnrollment(user.id, courseId);
  const canManage = user.roleId === "admin" || enrollment?.role === "teacher";

  if (!canManage) {
    const records = await getStudentCourseAttendance(courseId, user.id);
    return (
      <AttendanceShell copy={copy} courseId={courseId} attendanceDate={attendanceDate}>
        <h2 className="text-xl font-black text-slate-900">{copy.myAttendance}</h2>
        {records.length === 0 ? <p className="text-sm text-slate-500">{copy.noneRecorded}</p> : (
          <div className="overflow-hidden rounded-2xl border border-slate-100">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">{copy.date}</th><th className="px-4 py-3">{copy.status}</th></tr></thead>
              <tbody>{records.map((record) => <tr key={record.attendanceDate} className="border-t border-slate-100"><td className="px-4 py-3">{record.attendanceDate}</td><td className="px-4 py-3">{statusLabel(copy, record.status)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </AttendanceShell>
    );
  }

  const [students, sheet] = await Promise.all([getActiveCourseStudents(courseId), getAttendanceSheet(courseId, attendanceDate)]);

  return (
    <AttendanceShell copy={copy} courseId={courseId} attendanceDate={attendanceDate}>
      <div className="flex items-center justify-between gap-4">
        <div><h2 className="text-xl font-black text-slate-900">{copy.sheet}</h2><p className="text-sm text-slate-500">{copy.sheetBody}</p></div>
        {sheet.session ? <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">{statusLabel(copy, sheet.session.status)}</span> : null}
      </div>
      {students.length === 0 ? <p className="text-sm text-slate-500">{copy.noneEnrolled}</p> : (
        <form action={saveAttendanceAction} className="space-y-4">
          <input type="hidden" name="courseId" value={courseId} />
          <input type="hidden" name="attendanceDate" value={attendanceDate} />
          <div className="overflow-hidden rounded-2xl border border-slate-100">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">{copy.student}</th><th className="px-4 py-3">{copy.status}</th></tr></thead>
              <tbody>{students.map((student) => (
                <tr key={student.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-bold text-slate-800">{student.name || student.email}</td>
                  <td className="px-4 py-3"><select name={`status:${student.id}`} defaultValue={sheet.recordsByStudentId.get(student.id)?.status ?? "present"} className="h-10 rounded-xl border border-slate-200 bg-white px-3 font-semibold"><>{statuses.map((status) => <option key={status} value={status}>{copy.statusLabels[status]}</option>)}</></select></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className="flex gap-3"><button name="intent" value="draft" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-black text-slate-700">{copy.saveDraft}</button><button name="intent" value="confirm" className="rounded-xl bg-gela-green px-4 py-2 text-sm font-black text-white">{copy.confirm}</button></div>
        </form>
      )}
    </AttendanceShell>
  );
}

function AttendanceShell({ children, copy, courseId, attendanceDate }: { children: React.ReactNode; copy: AttendanceCopy; courseId: string; attendanceDate: string }) {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4"><div><Link href={`/courses/${courseId}`} className="text-sm font-black text-gela-green">{copy.back}</Link><h1 className="mt-1 text-3xl font-black text-slate-900">{copy.attendance}</h1></div><form method="get"><input type="date" name="date" defaultValue={attendanceDate} className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-semibold" /><button className="ml-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-black text-slate-700">{copy.view}</button></form></div>
      <section className="space-y-5 rounded-[2rem] border border-white/70 bg-white p-6 shadow-xl shadow-emerald-950/5">{children}</section>
    </div>
  );
}