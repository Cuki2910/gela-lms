import 'server-only';

import { and, eq } from 'drizzle-orm';

import { db } from '@/server/db';
import { virtualClassProviders } from '@/server/db/schema/calendar';

export function getEnabledVirtualClassProviders() {
  return db.select().from(virtualClassProviders).where(eq(virtualClassProviders.enabled, true)).all();
}

export function getVirtualClassProvider(providerId: string) {
  return db.select().from(virtualClassProviders).where(and(eq(virtualClassProviders.id, providerId), eq(virtualClassProviders.enabled, true))).get();
}
