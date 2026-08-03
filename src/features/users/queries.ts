import "server-only";

import { and, eq, isNull, desc } from "drizzle-orm";
import { db } from "@/server/db";
import { users } from "@/server/db/schema/users";
import { userImportBatches } from '@/server/db/schema/user_imports';
import { hasScopedCapability } from '@/server/auth/authorization';

type UserStatus = NonNullable<typeof users.$inferSelect.status>;

export async function getUsers(filters: { roleId?: string; status?: UserStatus } = {}) {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      roleId: users.roleId,
      status: users.status,
      mfaEnabled: users.mfaEnabled,
      mfaRequired: users.mfaRequired,
      phone: users.phone,
      studentCode: users.studentCode,
      teacherCode: users.teacherCode,
      campusId: users.campusId,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(and(isNull(users.deletedAt), filters.roleId ? eq(users.roleId, filters.roleId) : undefined, filters.status ? eq(users.status, filters.status) : undefined))
    .orderBy(desc(users.createdAt))
    .all();
  if (await hasScopedCapability('user.read')) return rows;
  const allowed = await Promise.all(rows.map(async (user) => user.campusId && await hasScopedCapability('user.read', 'organization', user.campusId)));
  return rows.filter((_, index) => allowed[index]);
}

export function getUserById(id: string) {
  return db.query.users.findFirst({
    where: eq(users.id, id),
  });
}

export async function getUserImportBatch(id: string, createdBy: string) {
  return db.select().from(userImportBatches).where(and(eq(userImportBatches.id, id), eq(userImportBatches.createdBy, createdBy))).get();
}
