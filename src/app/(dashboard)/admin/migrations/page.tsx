import { applyLegacyMigrationAction, previewLegacyMigrationAction } from '@/features/migrations/actions';
import { getLegacyMigrationBatch } from '@/features/migrations/queries';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { ActionError } from '@/components/shared/action-error';

export default async function LegacyMigrationPage({ searchParams }: { searchParams: Promise<{ batchId?: string; error?: string; ref?: string }> }) {
  await requireCapability('academic.write');
  const user = await requireUser();
  const { batchId, error, ref } = await searchParams;
  const batch = batchId ? await getLegacyMigrationBatch(batchId, user.id) : null;
  const isEnglish = user.locale.startsWith('en');
  const copy = isEnglish ? {
    eyebrow: 'Legacy LMS', title: 'Migration', intro: 'CSV mapping: course_title, section_title, activity_title, activity_type, event_title, event_date, meeting_url.',
    templates: 'Import templates', openCore: 'Open core import', preview: 'Preview migration', apply: 'Apply migration',
  } : {
    eyebrow: 'LMS cũ', title: 'Di trú dữ liệu', intro: 'Ánh xạ cột CSV: course_title, section_title, activity_title, activity_type, event_title, event_date, meeting_url.',
    templates: 'Mẫu import', openCore: 'Mở import chính', preview: 'Xem trước di trú', apply: 'Áp dụng di trú',
  };
  return <div className='mx-auto max-w-3xl space-y-6'><div><p className='text-sm font-black uppercase tracking-[0.24em] text-gela-green'>{copy.eyebrow}</p><h1 className='mt-1 text-3xl font-black'>{copy.title}</h1><p className='mt-2 text-sm text-slate-500'>{copy.intro}</p></div><section className='rounded-2xl bg-white p-5 shadow'><p className='mb-3 text-sm font-black'>{copy.templates}</p><div className='flex flex-wrap gap-2'>{['users', 'classes', 'courses', 'enrollments', 'groups', 'timetable', 'grades'].map((kind) => <a key={kind} href={`/api/import-templates/${kind}`} className='rounded-xl border px-3 py-2 text-xs font-black text-slate-700'>{kind}</a>)}</div><a href='/admin/imports' className='mt-4 inline-block rounded-xl bg-slate-900 px-3 py-2 text-xs font-black text-white'>{copy.openCore}</a></section><ActionError code={error} locale={user.locale} reference={ref} /><form action={previewLegacyMigrationAction} className='space-y-3 rounded-2xl bg-white p-5 shadow'><input name='file' type='file' accept='.csv,text/csv' required className='block w-full text-sm' /><button className='rounded-xl bg-gela-green px-4 py-2 text-sm font-black text-white'>{copy.preview}</button></form>{batch ? <section className='space-y-4 rounded-2xl bg-white p-5 shadow'><div className='flex items-center justify-between gap-3'><div><p className='font-black'>{batch.fileName}</p><p className='text-sm text-slate-500'>{batch.status}</p></div>{batch.status === 'preview' ? <form action={applyLegacyMigrationAction}><input type='hidden' name='batchId' value={batch.id} /><button className='rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white'>{copy.apply}</button></form> : null}</div><pre className='overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-emerald-100'>{JSON.stringify(JSON.parse(batch.reportJson), null, 2)}</pre></section> : null}</div>;
}
