import 'server-only';

import { eq } from 'drizzle-orm';

import { db } from '@/server/db';
import { users } from '@/server/db/schema/users';
import { decryptTotpSecret } from '@/server/auth/totp';

export async function getMfaSetup(userId: string) {
  const user = await db.select({
    mfaEnabled: users.mfaEnabled,
    mfaRequired: users.mfaRequired,
    mfaSecret: users.mfaSecret,
    mfaRecoveryCodesPreview: users.mfaRecoveryCodesPreview,
  }).from(users).where(eq(users.id, userId)).get();
  let recoveryCodes: string[] | null = null;
  try {
    const parsed: unknown = user?.mfaRecoveryCodesPreview ? JSON.parse(decryptTotpSecret(user.mfaRecoveryCodesPreview)) : null;
    recoveryCodes = Array.isArray(parsed) && parsed.every((code) => typeof code === 'string') ? parsed : null;
  } catch {}
  return {
    enabled: user?.mfaEnabled ?? false,
    required: user?.mfaRequired ?? false,
    secret: user?.mfaSecret ? decryptTotpSecret(user.mfaSecret) : null,
    recoveryCodes,
  };
}
