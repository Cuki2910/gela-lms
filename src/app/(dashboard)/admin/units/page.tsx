import { ActionError } from '@/components/shared/action-error';
import { createAcademicUnitAction, getAcademicUnits } from '@/features/academic/units';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';

export default async function AcademicUnitsPage({ searchParams }: { searchParams: Promise<{ error?: string; ref?: string }> }) {
  const [user, units, { error, ref }] = await Promise.all([requireUser(), getAcademicUnits(), searchParams]);
  await requireCapability('academic.write');
  const isEnglish = user.locale.startsWith('en');
  const copy = isEnglish ? {
    eyebrow: 'Academic structure', title: 'Academic units', intro: 'Create organizations, campuses, and schools for access control and class management.',
    name: 'Unit name', code: 'Unit code', organization: 'Organization', campus: 'Campus', school: 'School', noParent: 'No parent unit', create: 'Create unit',
    colName: 'Name', colCode: 'Code', colType: 'Type', colStatus: 'Status', active: 'Active', inactive: 'Inactive', empty: 'No academic units yet.',
  } : {
    eyebrow: 'Cấu trúc học vụ', title: 'Đơn vị học vụ', intro: 'Tạo tổ chức, cơ sở và trường phục vụ phân quyền và quản lý lớp.',
    name: 'Tên đơn vị', code: 'Mã đơn vị', organization: 'Tổ chức', campus: 'Cơ sở', school: 'Trường', noParent: 'Không có đơn vị cha', create: 'Tạo đơn vị',
    colName: 'Tên', colCode: 'Mã', colType: 'Loại', colStatus: 'Trạng thái', active: 'Hoạt động', inactive: 'Ngừng hoạt động', empty: 'Chưa có đơn vị học vụ nào.',
  };

  return <div className="mx-auto max-w-5xl space-y-6">
    <div><p className="text-sm font-black uppercase tracking-[0.24em] text-gela-green">{copy.eyebrow}</p><h1 className="mt-1 text-3xl font-black">{copy.title}</h1><p className="mt-2 text-sm font-semibold text-slate-500">{copy.intro}</p></div>
    <ActionError code={error} locale={user.locale} reference={ref} />
    <form action={createAcademicUnitAction} className="grid gap-3 rounded-2xl bg-white p-5 shadow sm:grid-cols-2 lg:grid-cols-4">
      <input name="name" required maxLength={120} placeholder={copy.name} className="rounded-xl border border-slate-200 px-3 py-2" />
      <input name="code" required maxLength={32} placeholder={copy.code} className="rounded-xl border border-slate-200 px-3 py-2" />
      <select name="type" defaultValue="campus" className="rounded-xl border border-slate-200 px-3 py-2"><option value="organization">{copy.organization}</option><option value="campus">{copy.campus}</option><option value="school">{copy.school}</option></select>
      <select name="parentId" defaultValue="" className="rounded-xl border border-slate-200 px-3 py-2"><option value="">{copy.noParent}</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name} ({unit.type})</option>)}</select>
      <button className="rounded-xl bg-gela-green px-4 py-2 font-black text-white sm:col-span-2 lg:col-span-4">{copy.create}</button>
    </form>
    <section className="overflow-hidden rounded-2xl bg-white shadow"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">{copy.colName}</th><th className="px-5 py-3">{copy.colCode}</th><th className="px-5 py-3">{copy.colType}</th><th className="px-5 py-3">{copy.colStatus}</th></tr></thead><tbody>{units.map((unit) => <tr key={unit.id} className="border-t border-slate-100"><td className="px-5 py-3 font-bold">{unit.name}</td><td className="px-5 py-3">{unit.code}</td><td className="px-5 py-3 capitalize">{unit.type}</td><td className="px-5 py-3">{unit.active ? copy.active : copy.inactive}</td></tr>)}{units.length === 0 ? <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-500">{copy.empty}</td></tr> : null}</tbody></table></section>
  </div>;
}
