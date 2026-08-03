import 'server-only';

import { createHash } from 'node:crypto';
import { and, eq, gt, isNull } from 'drizzle-orm';

import { generateId, generateToken } from '@/lib/crypto';
import { sendEmail } from '@/server/email/send-email';
import { db } from '@/server/db';
import { emailVerifications } from '@/server/db/schema/email_verifications';
import { users } from '@/server/db/schema/users';

export async function sendEmailVerification(userId: string, email: string) {
  const token = generateToken();
  await db.insert(emailVerifications).values({ id: generateId(), userId, tokenHash: createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + 60 * 60 * 1000) });
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const user = await db.select({ locale: users.locale }).from(users).where(eq(users.id, userId)).get();
  const isEnglish = user?.locale === 'en-US';
  await sendEmail({ to: email, subject: isEnglish ? 'Verify your GELA email' : 'Xác minh email GELA', text: isEnglish ? `Verify your email: ${origin}/verify-email?token=${token}` : `Xác minh email của bạn: ${origin}/verify-email?token=${token}` });
}

export async function verifyEmailToken(token: string) {
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const row = await db.query.emailVerifications.findFirst({ where: and(eq(emailVerifications.tokenHash, tokenHash), isNull(emailVerifications.usedAt), gt(emailVerifications.expiresAt, new Date())) });
  if (!row) return false;
  await db.transaction(async (transaction) => {
    await transaction.update(emailVerifications).set({ usedAt: new Date() }).where(eq(emailVerifications.id, row.id));
    await transaction.update(users).set({ emailVerified: Date.now() }).where(eq(users.id, row.userId));
  });
  return true;
}
