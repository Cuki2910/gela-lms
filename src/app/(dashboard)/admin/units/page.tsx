import { ActionError } from '@/components/shared/action-error';
import { createAcademicUnitAction, getAcademicUnits } from '@/features/academic/units';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';

export default async function AcademicUnitsPage({ searchParams }: { searchParams: Promise<{ error?: string; ref?: string }> }) {
  const [user, units, { error, ref }] = await Promise.all([requireUser(), getAcademicUnits(), searchParams]);
  await requireCapability('academic.write');

  return <div className="mx-auto max-w-5xl space-y-6">
    <div><p className="text-sm font-black uppercase tracking-[0.24em] text-[#72bf44]">Academic structure</p><h1 className="mt-1 text-3xl font-black">Academic units</h1><p className="mt-2 text-sm font-semibold text-slate-500">Create organizations, campuses, and schools for access control and class management.</p></div>
    <ActionError code={error} locale={user.locale} reference={ref} />
    <form action={createAcademicUnitAction} className="grid gap-3 rounded-2xl bg-white p-5 shadow sm:grid-cols-2 lg:grid-cols-4">
      <input name="name" required maxLength={120} placeholder="Unit name" className="rounded-xl border border-slate-200 px-3 py-2" />
      <input name="code" required maxLength={32} placeholder="Unit code" className="rounded-xl border border-slate-200 px-3 py-2" />
      <select name="type" defaultValue="campus" className="rounded-xl border border-slate-200 px-3 py-2"><option value="organization">Organization</option><option value="campus">Campus</option><option value="school">School</option></select>
      <select name="parentId" defaultValue="" className="rounded-xl border border-slate-200 px-3 py-2"><option value="">No parent unit</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name} ({unit.type})</option>)}</select>
      <button className="rounded-xl bg-[#72bf44] px-4 py-2 font-black text-white sm:col-span-2 lg:col-span-4">Create unit</button>
    </form>
    <section className="overflow-hidden rounded-2xl bg-white shadow"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Name</th><th className="px-5 py-3">Code</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Status</th></tr></thead><tbody>{units.map((unit) => <tr key={unit.id} className="border-t border-slate-100"><td className="px-5 py-3 font-bold">{unit.name}</td><td className="px-5 py-3">{unit.code}</td><td className="px-5 py-3 capitalize">{unit.type}</td><td className="px-5 py-3">{unit.active ? 'Active' : 'Inactive'}</td></tr>)}{units.length === 0 ? <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-500">No academic units yet.</td></tr> : null}</tbody></table></section>
  </div>;
}
