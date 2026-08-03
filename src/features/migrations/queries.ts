import 'server-only';

import { and, eq } from 'drizzle-orm';

import { db } from '@/server/db';
import { legacyMigrationBatches } from '@/server/db/schema/migrations';

export async function getLegacyMigrationBatch(id: string, userId: string) {
  return db.select().from(legacyMigrationBatches).where(and(
    eq(legacyMigrationBatches.id, id),
    eq(legacyMigrationBatches.createdBy, userId),
  )).get();
}
