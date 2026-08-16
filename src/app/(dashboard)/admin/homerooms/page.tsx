import { ActionError } from '@/components/shared/action-error';
import { getAcademicUnits } from '@/features/academic/units';
import { assignHomeroomStudentAction, bulkAssignHomeroomStudentsAction, createHomeroomAction, getHomerooms } from '@/features/homerooms';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';

export default async function HomeroomsPage({ searchParams }: { searchParams: Promise<{ error?: string; ref?: string }> }) {
  const [user, units, rooms, { error, ref }] = await Promise.all([requireUser(), getAcademicUnits(), getHomerooms(), searchParams]);
  await requireCapability('academic.write');
  const campuses = units.filter((unit) => unit.active && (unit.type === 'campus' || unit.type === 'school'));
  const isEnglish = user.locale.startsWith('en');
  const copy = isEnglish ? {
    eyebrow: 'Academic structure', title: 'Homerooms', intro: 'Set up classes, capacity limits, and student assignments.',
    selectCampus: 'Select a campus', name: 'Homeroom name', teacherEmail: 'Teacher email (optional)', enforce: 'Enforce capacity', create: 'Create homeroom',
    students: 'students', capacityEnforced: 'capacity enforced', studentEmail: 'Student email', add: 'Add', bulkPlaceholder: 'Separate student emails with commas or new lines', addBulk: 'Add in bulk', empty: 'No homerooms yet.',
  } : {
    eyebrow: 'Cấu trúc học vụ', title: 'Lớp chủ nhiệm', intro: 'Thiết lập lớp, sĩ số tối đa và phân công học sinh.',
    selectCampus: 'Chọn cơ sở', name: 'Tên lớp', teacherEmail: 'Email giáo viên (tùy chọn)', enforce: 'Giới hạn sĩ số', create: 'Tạo lớp chủ nhiệm',
    students: 'học sinh', capacityEnforced: 'đã giới hạn sĩ số', studentEmail: 'Email học sinh', add: 'Thêm', bulkPlaceholder: 'Nhập email học sinh, cách nhau bằng dấu phẩy hoặc xuống dòng', addBulk: 'Thêm hàng loạt', empty: 'Chưa có lớp chủ nhiệm nào.',
  };

  return <div className="mx-auto max-w-5xl space-y-6">
    <div><p className="text-sm font-black uppercase tracking-[0.24em] text-gela-green">{copy.eyebrow}</p><h1 className="mt-1 text-3xl font-black">{copy.title}</h1><p className="mt-2 text-sm font-semibold text-slate-500">{copy.intro}</p></div>
    <ActionError code={error} locale={user.locale} reference={ref} />
    <form action={createHomeroomAction} className="grid gap-3 rounded-2xl bg-white p-5 shadow sm:grid-cols-2 lg:grid-cols-4">
      <select name="campusId" required className="rounded-xl border border-slate-200 px-3 py-2"><option value="">{copy.selectCampus}</option>{campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}</select>
      <input name="name" required maxLength={120} placeholder={copy.name} className="rounded-xl border border-slate-200 px-3 py-2" />
      <input name="capacity" required type="number" min={1} max={500} defaultValue={30} className="rounded-xl border border-slate-200 px-3 py-2" />
      <input name="teacherEmail" type="email" placeholder={copy.teacherEmail} className="rounded-xl border border-slate-200 px-3 py-2" />
      <label className="flex items-center gap-2 text-sm font-bold text-slate-700 lg:col-span-2"><input name="enforceCapacity" type="checkbox" /> {copy.enforce}</label>
      <button className="rounded-xl bg-gela-green px-4 py-2 font-black text-white lg:col-span-2">{copy.create}</button>
    </form>
    <div className="grid gap-4 md:grid-cols-2">{rooms.map((room) => <section key={room.id} className="space-y-4 rounded-2xl bg-white p-5 shadow"><div><h2 className="text-lg font-black">{room.name}</h2><p className="text-sm font-semibold text-slate-500">{room.studentCount}/{room.capacity} {copy.students}{room.enforceCapacity ? ` - ${copy.capacityEnforced}` : ''}</p></div><form action={assignHomeroomStudentAction} className="flex gap-2"><input type="hidden" name="homeroomId" value={room.id} /><input name="email" required type="email" placeholder={copy.studentEmail} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm" /><button className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-black">{copy.add}</button></form><form action={bulkAssignHomeroomStudentsAction} className="space-y-2"><input type="hidden" name="homeroomId" value={room.id} /><textarea name="emails" required placeholder={copy.bulkPlaceholder} className="min-h-20 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" /><button className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-black text-white">{copy.addBulk}</button></form></section>)}{rooms.length === 0 ? <p className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow md:col-span-2">{copy.empty}</p> : null}</div>
  </div>;
}
