import { requireCapability } from '@/server/auth/authorization';
import { db } from '@/server/db';
import { virtualClassProviders } from '@/server/db/schema/calendar';
import { checkVirtualClassProviderAction, createVirtualClassProviderAction } from '@/features/calendar/provider-actions';
import { requireUser } from '@/server/auth/session';
import { ActionError } from '@/components/shared/action-error';

export default async function VirtualProvidersPage({ searchParams }: { searchParams: Promise<{ error?: string; ref?: string }> }) {
  const [user, { error, ref }] = await Promise.all([requireUser(), searchParams]);
  await requireCapability('provider.manage');
  const copy = user.locale.startsWith('en') ? { title: 'Virtual class providers', name: 'Provider name', add: 'Add provider', check: 'Check', credential: 'API credential', unchecked: 'Unchecked' } : { title: 'Nhà cung cấp lớp học trực tuyến', name: 'Tên nhà cung cấp', add: 'Thêm nhà cung cấp', check: 'Kiểm tra', credential: 'Khóa API', unchecked: 'Chưa kiểm tra' };
  const providers = await db.select().from(virtualClassProviders).all();
  return <div className="mx-auto max-w-3xl space-y-6"><h1 className="text-3xl font-black">{copy.title}</h1><ActionError code={error} locale={user.locale} reference={ref} /><form action={createVirtualClassProviderAction} className="grid gap-3 rounded-2xl bg-white p-5 shadow sm:grid-cols-4"><input name="name" placeholder={copy.name} required /><input name="joinUrlPrefix" type="url" placeholder="https://meet.google.com/" required /><input name="credential" type="password" placeholder={copy.credential} autoComplete="new-password" /><button className="rounded-xl bg-gela-green px-4 py-2 font-black text-white">{copy.add}</button></form><div className="space-y-3">{providers.map((provider) => <div key={provider.id} className="flex items-center justify-between rounded-2xl bg-white p-4 shadow"><span><b>{provider.name}</b><br /><small>{provider.joinUrlPrefix} · {provider.lastCheckStatus ?? copy.unchecked}</small></span><form action={checkVirtualClassProviderAction}><input type="hidden" name="providerId" value={provider.id} /><button className="rounded-xl border px-3 py-2 text-sm font-black">{copy.check}</button></form></div>)}</div></div>;
}
