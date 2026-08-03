import { getFilteredAdminLiveClasses, getLiveClassFilterOptions } from '@/features/calendar/admin-queries';
import { parseDateTimeLocal, formatDateTime } from '@/lib/date-time';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';

type LiveClassSearchParams = { courseId?: string; teacherId?: string; providerId?: string; from?: string; to?: string };

function parseDate(value: string | undefined, timezone: string, endOfDay = false) {
  return value ? parseDateTimeLocal(`${value}T${endOfDay ? '23:59' : '00:00'}`, timezone) ?? undefined : undefined;
}

export default async function AdminLiveClassesPage({ searchParams }: { searchParams: Promise<LiveClassSearchParams> }) {
  await requireCapability('live_class.read');
  const [user, filters] = await Promise.all([requireUser(), searchParams]);
  const from = parseDate(filters.from, user.timezone);
  const to = parseDate(filters.to, user.timezone, true);
  const [report, options] = await Promise.all([
    getFilteredAdminLiveClasses({ courseId: filters.courseId, teacherId: filters.teacherId, providerId: filters.providerId, from, to }),
    getLiveClassFilterOptions(),
  ]);
  const isEnglish = user.locale.startsWith('en');
  const copy = isEnglish
    ? { title: 'Virtual classes', total: 'Total', started: 'Started', ended: 'Ended', minutes: 'minutes', course: 'Course', class: 'Class', teacher: 'Teacher', provider: 'Provider', date: 'Date', status: 'Status', duration: 'Duration', recording: 'Recording', error: 'Error', all: 'All', from: 'From', to: 'To', filter: 'Filter', yes: 'Yes', no: 'No' }
    : { title: 'Lớp trực tuyến', total: 'Tổng', started: 'Đã bắt đầu', ended: 'Đã kết thúc', minutes: 'phút', course: 'Khóa học', class: 'Lớp', teacher: 'Giáo viên', provider: 'Nhà cung cấp', date: 'Ngày', status: 'Trạng thái', duration: 'Thời lượng', recording: 'Bản ghi', error: 'Lỗi', all: 'Tất cả', from: 'Từ ngày', to: 'Đến ngày', filter: 'Lọc', yes: 'Có', no: 'Không' };

  return <div className="space-y-6"><div><h1 className="text-3xl font-black">{copy.title}</h1><p className="text-sm text-slate-500">{copy.total} {report.total} · {copy.started} {report.started} · {copy.ended} {report.ended} · {report.duration} {copy.minutes}</p><div className="mt-3 flex gap-2"><a href="/api/reports/virtual-classes" className="rounded-xl border px-3 py-2 text-sm font-black">CSV</a><a href="/api/reports/virtual-classes?format=xlsx" className="rounded-xl border px-3 py-2 text-sm font-black">XLSX</a><a href="/api/reports/virtual-classes?format=pdf" className="rounded-xl border px-3 py-2 text-sm font-black">PDF</a></div></div><form className="grid gap-2 rounded-2xl bg-white p-4 shadow md:grid-cols-6"><select name="courseId" defaultValue={filters.courseId}><option value="">{copy.course}: {copy.all}</option>{options.courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select><select name="teacherId" defaultValue={filters.teacherId}><option value="">{copy.teacher}: {copy.all}</option>{options.teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select><select name="providerId" defaultValue={filters.providerId}><option value="">{copy.provider}: {copy.all}</option>{options.providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</select><input type="date" name="from" defaultValue={filters.from} aria-label={copy.from} /><input type="date" name="to" defaultValue={filters.to} aria-label={copy.to} /><button className="rounded-xl bg-slate-900 px-3 py-2 font-black text-white">{copy.filter}</button></form><div className="overflow-x-auto rounded-2xl bg-white p-5 shadow"><table className="w-full text-left text-sm"><thead><tr><th>{copy.course}</th><th>{copy.class}</th><th>{copy.teacher}</th><th>{copy.provider}</th><th>{copy.date}</th><th>{copy.status}</th><th>{copy.duration}</th><th>{copy.recording}</th><th>{copy.error}</th></tr></thead><tbody>{report.rows.map((row) => <tr key={row.id} className="border-t"><td className="py-3">{row.courseTitle}</td><td>{row.title}</td><td>{row.teacherName ?? '-'}</td><td>{row.providerName ?? '-'}</td><td>{formatDateTime(row.eventDate, user.locale, user.timezone)}</td><td>{row.status}</td><td>{row.duration ?? 0}</td><td>{row.recordingUrl ? copy.yes : copy.no}</td><td>{row.meetingError ?? '-'}</td></tr>)}</tbody></table></div></div>;
}
