import { applyCoreImportAction, getCoreImportBatch, previewCoreImportAction } from '@/features/imports/core-imports';
import { requireUser } from '@/server/auth/session';
import { requireCapability } from '@/server/auth/authorization';
import { ActionError } from '@/components/shared/action-error';

export default async function ImportsPage({ searchParams }: { searchParams: Promise<{ batchId?: string; error?: string; ref?: string }> }) {
  await requireCapability('academic.write');
  const user = await requireUser(); const params = await searchParams; const batch = params.batchId ? await getCoreImportBatch(params.batchId, user.id) : null; const issues = batch ? JSON.parse(batch.issuesJson) as Array<{ row: number; message: string }> : [];
  const isEnglish = user.locale.startsWith('en');
  const copy = isEnglish ? {
    eyebrow: 'Data transfer', title: 'Core imports', intro: 'CSV preview, dry-run, per-row validation, idempotent apply.',
    classes: 'Classes', courses: 'Courses', enrollments: 'Enrollments', groups: 'Groups', grades: 'Grades', idempotencyKey: 'Idempotency key', preview: 'Preview', apply: 'Apply import',
  } : {
    eyebrow: 'Chuyển dữ liệu', title: 'Import chính', intro: 'Xem trước CSV, chạy thử, kiểm tra từng dòng, áp dụng không lặp.',
    classes: 'Lớp học', courses: 'Khóa học', enrollments: 'Ghi danh', groups: 'Nhóm', grades: 'Điểm', idempotencyKey: 'Idempotency key', preview: 'Xem trước', apply: 'Áp dụng import',
  };
  return <div className='mx-auto max-w-3xl space-y-6'><div><p className='text-sm font-black uppercase tracking-[0.24em] text-gela-green'>{copy.eyebrow}</p><h1 className='mt-1 text-3xl font-black'>{copy.title}</h1><p className='mt-2 text-sm text-slate-500'>{copy.intro}</p></div><ActionError code={params.error} locale={user.locale} reference={params.ref} /><form action={previewCoreImportAction} className='flex flex-wrap gap-3 rounded-2xl bg-white p-5 shadow'><select name='kind' className='rounded-xl border px-3 py-2'><option value='classes'>{copy.classes}</option><option value='courses'>{copy.courses}</option><option value='enrollments'>{copy.enrollments}</option><option value='groups'>{copy.groups}</option><option value='grades'>{copy.grades}</option></select><input name='file' type='file' accept='.csv,text/csv' required className='text-sm' /><input name='idempotencyKey' placeholder={copy.idempotencyKey} className='rounded-xl border px-3 py-2 text-sm' /><button className='rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white'>{copy.preview}</button></form>{batch ? <section className='rounded-2xl bg-white p-5 shadow'><p className='font-black'>{batch.kind} · {batch.status}</p><pre className='mt-3 overflow-x-auto rounded-xl bg-slate-950 p-3 text-xs text-emerald-100'>{JSON.stringify({ report: JSON.parse(batch.reportJson), issues }, null, 2)}</pre>{batch.status === 'preview' && !issues.length ? <form action={applyCoreImportAction} className='mt-4'><input type='hidden' name='batchId' value={batch.id} /><button className='rounded-xl bg-gela-green px-4 py-2 text-sm font-black text-white'>{copy.apply}</button></form> : null}</section> : null}</div>;
}
