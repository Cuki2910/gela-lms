import { ActionError } from '@/components/shared/action-error';
import { getAcademicUnits } from '@/features/academic/units';
import { assignHomeroomStudentAction, bulkAssignHomeroomStudentsAction, createHomeroomAction, getHomerooms } from '@/features/homerooms';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';

export default async function HomeroomsPage({ searchParams }: { searchParams: Promise<{ error?: string; ref?: string }> }) {
  const [user, units, rooms, { error, ref }] = await Promise.all([requireUser(), getAcademicUnits(), getHomerooms(), searchParams]);
  await requireCapability('academic.write');
  const campuses = units.filter((unit) => unit.active && (unit.type === 'campus' || unit.type === 'school'));

  return <div className="mx-auto max-w-5xl space-y-6">
    <div><p className="text-sm font-black uppercase tracking-[0.24em] text-[#72bf44]">Academic structure</p><h1 className="mt-1 text-3xl font-black">Homerooms</h1><p className="mt-2 text-sm font-semibold text-slate-500">Set up classes, capacity limits, and student assignments.</p></div>
    <ActionError code={error} locale={user.locale} reference={ref} />
    <form action={createHomeroomAction} className="grid gap-3 rounded-2xl bg-white p-5 shadow sm:grid-cols-2 lg:grid-cols-4">
      <select name="campusId" required className="rounded-xl border border-slate-200 px-3 py-2"><option value="">Select a campus</option>{campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}</select>
      <input name="name" required maxLength={120} placeholder="Homeroom name" className="rounded-xl border border-slate-200 px-3 py-2" />
      <input name="capacity" required type="number" min={1} max={500} defaultValue={30} className="rounded-xl border border-slate-200 px-3 py-2" />
      <input name="teacherEmail" type="email" placeholder="Teacher email (optional)" className="rounded-xl border border-slate-200 px-3 py-2" />
      <label className="flex items-center gap-2 text-sm font-bold text-slate-700 lg:col-span-2"><input name="enforceCapacity" type="checkbox" /> Enforce capacity</label>
      <button className="rounded-xl bg-[#72bf44] px-4 py-2 font-black text-white lg:col-span-2">Create homeroom</button>
    </form>
    <div className="grid gap-4 md:grid-cols-2">{rooms.map((room) => <section key={room.id} className="space-y-4 rounded-2xl bg-white p-5 shadow"><div><h2 className="text-lg font-black">{room.name}</h2><p className="text-sm font-semibold text-slate-500">{room.studentCount}/{room.capacity} students{room.enforceCapacity ? ' - capacity enforced' : ''}</p></div><form action={assignHomeroomStudentAction} className="flex gap-2"><input type="hidden" name="homeroomId" value={room.id} /><input name="email" required type="email" placeholder="Student email" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm" /><button className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-black">Add</button></form><form action={bulkAssignHomeroomStudentsAction} className="space-y-2"><input type="hidden" name="homeroomId" value={room.id} /><textarea name="emails" required placeholder="Separate student emails with commas or new lines" className="min-h-20 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" /><button className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-black text-white">Add in bulk</button></form></section>)}{rooms.length === 0 ? <p className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow md:col-span-2">No homerooms yet.</p> : null}</div>
  </div>;
}
