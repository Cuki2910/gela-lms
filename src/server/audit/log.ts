import "server-only";

import { db } from "@/server/db";
import { auditLog } from "@/server/db/schema/audit";
import { generateId } from "@/lib/crypto";

export async function logAudit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  metadata?: Record<string, unknown>,
  context?: { ipAddress?: string; result?: 'success' | 'failure' }
) {
  await db.insert(auditLog).values({
    id: generateId(),
    actorId,
    action,
    entityType,
    entityId,
    metadata: metadata ? JSON.stringify(metadata) : null,
    ipAddress: context?.ipAddress ?? null,
    result: context?.result ?? 'success',
  });
}
