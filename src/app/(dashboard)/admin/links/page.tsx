import { Link2 } from "lucide-react";
import type { Metadata } from "next";

import { getAdminParentLinks } from "@/features/dashboard/role-queries";
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { createParentLinkAction } from '@/features/parent/actions';
import { getLinkableUsers } from '@/features/parent/queries';

export const metadata: Metadata = {
  title: "Parent-student links | GELA online",
};

export default async function AdminParentLinksPage() {
  const user = await requireUser();
  await requireCapability('parent_link.write');
  const [links, linkableUsers] = await Promise.all([getAdminParentLinks(), getLinkableUsers()]);
  const copy = user.locale.startsWith('en') ? {
    title: 'Parent-student links',
    intro: 'View and create active parent-student links.',
    selectParent: 'Select parent',
    selectStudent: 'Select student',
    father: 'Father',
    mother: 'Mother',
    guardian: 'Guardian',
    create: 'Create link',
    parent: 'Parent',
    student: 'Student',
    relationship: 'Relationship',
    unknown: 'Unknown',
    empty: 'No parent-student links yet.',
  } : {
    title: '\u004c\u0069\u00ea\u006e \u006b\u1ebf\u0074 \u0070\u0068\u1ee5 \u0068\u0075\u0079\u006e\u0068 - \u0068\u1ecd\u0063 \u0073\u0069\u006e\u0068',
    intro: '\u0058\u0065\u006d \u0076\u00e0 \u0074\u1ea1\u006f \u006c\u0069\u00ea\u006e \u006b\u1ebf\u0074 \u0070\u0068\u1ee5 \u0068\u0075\u0079\u006e\u0068 - \u0068\u1ecd\u0063 \u0073\u0069\u006e\u0068 \u0111\u0061\u006e\u0067 \u0068\u0069\u1ec7\u0075 \u006c\u1ef1\u0063.',
    selectParent: '\u0043\u0068\u1ecd\u006e \u0070\u0068\u1ee5 \u0068\u0075\u0079\u006e\u0068',
    selectStudent: '\u0043\u0068\u1ecd\u006e \u0068\u1ecd\u0063 \u0073\u0069\u006e\u0068',
    father: '\u0043\u0068\u0061',
    mother: 'M\u1eb9',
    guardian: 'Ng\u01b0\u1eddi gi\u00e1m h\u1ed9',
    create: 'T\u1ea1o li\u00ean k\u1ebft',
    parent: 'Ph\u1ee5 huynh',
    student: 'H\u1ecd\u0063 sinh',
    relationship: 'Quan h\u1ec7',
    unknown: 'Kh\u00f4ng r\u00f5',
    empty: 'Ch\u01b0a c\u00f3 li\u00ean k\u1ebft ph\u1ee5 huynh - h\u1ecd\u0063 sinh.',
  };
  const relationships: Record<string, string> = { father: copy.father, mother: copy.mother, guardian: copy.guardian };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-black uppercase tracking-[0.24em] text-gela-green">Admin</p>
        <h1 className="mt-1 flex items-center gap-2 text-3xl font-black tracking-tight text-slate-900">
          <Link2 className="h-7 w-7 text-gela-green" />
          {copy.title}
        </h1>
        <p className="mt-2 text-sm font-semibold text-slate-500">{copy.intro}</p>
      </div>

      <form action={createParentLinkAction} className="grid gap-3 rounded-2xl border border-slate-100 bg-white p-5 md:grid-cols-4">
        <select name="parentId" required className="rounded-xl border border-slate-200 px-3 py-2 text-sm"><option value="">{copy.selectParent}</option>{linkableUsers.parents.map((parent) => <option key={parent.id} value={parent.id}>{parent.name ?? parent.email}</option>)}</select>
        <select name="studentId" required className="rounded-xl border border-slate-200 px-3 py-2 text-sm"><option value="">{copy.selectStudent}</option>{linkableUsers.students.map((student) => <option key={student.id} value={student.id}>{student.name ?? student.email}</option>)}</select>
        <select name="relationship" defaultValue="guardian" className="rounded-xl border border-slate-200 px-3 py-2 text-sm"><option value="father">{copy.father}</option><option value="mother">{copy.mother}</option><option value="guardian">{copy.guardian}</option></select>
        <button className="rounded-xl bg-gela-green px-4 py-2 text-sm font-black text-white">{copy.create}</button>
      </form>

      <div className="overflow-hidden rounded-[2rem] border border-white/70 bg-white/80 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-slate-100"><th className="px-6 py-4 font-black text-slate-500">{copy.parent}</th><th className="px-6 py-4 font-black text-slate-500">{copy.student}</th><th className="px-6 py-4 font-black text-slate-500">{copy.relationship}</th></tr></thead>
            <tbody>
              {links.map((link) => <tr key={link.id} className="border-b border-slate-50 transition hover:bg-slate-50/50"><td className="px-6 py-4"><p className="font-bold text-slate-800">{link.parent?.name ?? copy.unknown}</p><p className="text-xs font-semibold text-slate-500">{link.parent?.email}</p></td><td className="px-6 py-4"><p className="font-bold text-slate-800">{link.student?.name ?? copy.unknown}</p><p className="text-xs font-semibold text-slate-500">{link.student?.email}</p></td><td className="px-6 py-4"><span className="rounded-full bg-[#e8f5e1] px-3 py-1 text-xs font-black text-gela-green-dark">{relationships[link.relationship] ?? link.relationship}</span></td></tr>)}
              {links.length === 0 ? <tr><td colSpan={3} className="px-6 py-10 text-center text-sm font-semibold text-slate-500">{copy.empty}</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}