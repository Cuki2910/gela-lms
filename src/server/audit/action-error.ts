import "server-only";

import { redirect } from "next/navigation";

import { generateId } from "@/lib/crypto";
import { logAudit } from "@/server/audit/log";

export async function redirectWithActionError(actorId: string | null, path: string, code: string, action: string, metadata?: Record<string, unknown>): Promise<never> {
  const reference = generateId();
  await logAudit(actorId, action, "action_error", reference, { code, ...metadata }, { result: "failure" });
  const separator = path.includes("?") ? "&" : "?";
  redirect(`${path}${separator}error=${encodeURIComponent(code)}&ref=${encodeURIComponent(reference)}`);
}