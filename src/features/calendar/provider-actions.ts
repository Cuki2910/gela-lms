'use server';

import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { generateId } from '@/lib/crypto';
import { decryptSecret, encryptSecret } from '@/server/crypto/secrets';
import { logAudit } from '@/server/audit/log';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { redirectWithActionError } from '@/server/audit/action-error';
import { db } from '@/server/db';
import { virtualClassProviders } from '@/server/db/schema/calendar';

const providerSchema = z.object({ name: z.string().trim().min(2).max(80), joinUrlPrefix: z.url().startsWith('https://'), credential: z.string().trim().min(8).max(4_096).optional().or(z.literal('')) });

export async function createVirtualClassProviderAction(formData: FormData) {
  const actor = await requireUser();
  await requireCapability('provider.manage');
  const parsed = providerSchema.safeParse({ name: formData.get('name'), joinUrlPrefix: formData.get('joinUrlPrefix'), credential: formData.get('credential') });
  if (!parsed.success) return redirectWithActionError(actor.id, '/admin/virtual-providers', 'validation', 'virtual_provider.create_failed');
  const id = generateId();
  await db.insert(virtualClassProviders).values({ id, name: parsed.data.name, joinUrlPrefix: parsed.data.joinUrlPrefix, credentialEncrypted: parsed.data.credential ? encryptSecret(parsed.data.credential) : null });
  await logAudit(actor.id, 'virtual_provider.created', 'virtual_class_provider', id);
  redirect('/admin/virtual-providers');
}

export async function checkVirtualClassProviderAction(formData: FormData) {
  await requireCapability('provider.manage');
  const providerId = String(formData.get('providerId') ?? '');
  const provider = await db.select().from(virtualClassProviders).where(eq(virtualClassProviders.id, providerId)).get();
  if (!provider) redirect('/admin/virtual-providers');
  let status = 'unreachable';
  try {
    const credential = provider.credentialEncrypted ? decryptSecret(provider.credentialEncrypted) : null;
    const response = await fetch(provider.joinUrlPrefix, { method: 'HEAD', headers: credential ? { authorization: `Bearer ${credential}` } : undefined, redirect: 'manual', signal: AbortSignal.timeout(5_000) });
    status = response.status < 500 ? `http_${response.status}` : 'unhealthy';
  } catch {}
  await db.update(virtualClassProviders).set({ lastCheckedAt: new Date(), lastCheckStatus: status }).where(eq(virtualClassProviders.id, provider.id));
  await logAudit((await requireUser()).id, 'virtual_provider.connection_checked', 'virtual_class_provider', provider.id, { status });
  redirect('/admin/virtual-providers');
}
