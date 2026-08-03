import 'server-only';

import { and, desc, eq, gte, like, lte } from 'drizzle-orm';

import { requireCapability } from '@/server/auth/authorization';
import { db } from '@/server/db';
import { auditLog } from '@/server/db/schema/audit';
import { users } from '@/server/db/schema/users';

export type AuditFilters = {
  action?: string;
  actorId?: string;
  entityType?: string;
  entityId?: string;
  ipAddress?: string;
  result?: 'success' | 'failure';
  from?: Date;
  to?: Date;
};

export async function getAuditEvents(filters: AuditFilters) {
  await requireCapability('audit.read');
  const conditions = [];
  if (filters.action) conditions.push(like(auditLog.action, `%${filters.action}%`));
  if (filters.actorId) conditions.push(eq(auditLog.actorId, filters.actorId));
  if (filters.entityType) conditions.push(like(auditLog.entityType, `%${filters.entityType}%`));
  if (filters.entityId) conditions.push(eq(auditLog.entityId, filters.entityId));
  if (filters.ipAddress) conditions.push(eq(auditLog.ipAddress, filters.ipAddress));
  if (filters.result) conditions.push(eq(auditLog.result, filters.result));
  if (filters.from) conditions.push(gte(auditLog.createdAt, filters.from));
  if (filters.to) conditions.push(lte(auditLog.createdAt, filters.to));

  return db.select({
    id: auditLog.id,
    actorId: auditLog.actorId,
    actorName: users.name,
    actorEmail: users.email,
    action: auditLog.action,
    entityType: auditLog.entityType,
    entityId: auditLog.entityId,
    ipAddress: auditLog.ipAddress,
    result: auditLog.result,
    createdAt: auditLog.createdAt,
  }).from(auditLog)
    .leftJoin(users, eq(auditLog.actorId, users.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(auditLog.createdAt))
    .limit(200)
    .all();
}
