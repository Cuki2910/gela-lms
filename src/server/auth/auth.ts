import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { and, count, eq, gt } from "drizzle-orm";

import { verifyPassword, generateId } from "@/lib/crypto";
import { db } from "@/server/db";
import { loginAttempts } from "@/server/db/schema/login_attempts";
import { users } from "@/server/db/schema/users";
import { appSettings } from "@/server/db/schema/operations";
import { logAudit } from '@/server/audit/log';

import { getClientIp } from '@/server/auth/client-ip';
import { consumeRecoveryCode, decryptTotpSecret, verifyTotp } from '@/server/auth/totp';
import { requireAuthSecret } from '@/server/auth/secret';

const authSecret = requireAuthSecret();
const sessionMaxAge = Number.parseInt(process.env.AUTH_SESSION_MAX_AGE_SECONDS ?? '28800', 10);
const sessionIdleSeconds = Number.isSafeInteger(sessionMaxAge) && sessionMaxAge >= 900 ? sessionMaxAge : 28800;

function positiveSetting(value: string | undefined, fallback: number, minimum: number, maximum: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isSafeInteger(parsed) && parsed >= minimum && parsed <= maximum ? parsed : fallback;
}

async function recordFailedLogin(email: string, ipAddress: string, now: Date, action = 'auth.login_failed') {
  await db.insert(loginAttempts).values({ id: generateId(), identifier: email, ipAddress, createdAt: now });
  await logAudit(null, action, 'account', email, undefined, { ipAddress, result: 'failure' });
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: authSecret,
  trustHost: true,
  session: { strategy: "jwt", maxAge: sessionIdleSeconds, updateAge: 900 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        username: {},
        password: {},
        otp: {},
      },
      async authorize(credentials, request) {
        const username = String(credentials?.username ?? "").trim().toLowerCase();
        const password = String(credentials?.password ?? "");
        if (!username || !password) return null;

        const email = username.includes("@") ? username : `${username}@gela.edu.vn`;
        const ipAddress = getClientIp(request.headers);
        const now = new Date();
        const [attemptsSetting, windowSetting] = await Promise.all([
          db.select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, "auth_login_max_attempts")).get(),
          db.select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, "auth_login_window_seconds")).get(),
        ]);
        const maxAttempts = positiveSetting(attemptsSetting?.value, 5, 3, 20);
        const windowSeconds = positiveSetting(windowSetting?.value, 900, 60, 86_400);
        const windowStart = new Date(now.getTime() - windowSeconds * 1000);
        const [emailAttempts, ipAttempts] = await Promise.all([
          db.select({ count: count() }).from(loginAttempts)
            .where(and(eq(loginAttempts.identifier, email), gt(loginAttempts.createdAt, windowStart))).get(),
          db.select({ count: count() }).from(loginAttempts)
            .where(and(eq(loginAttempts.ipAddress, ipAddress), gt(loginAttempts.createdAt, windowStart))).get(),
        ]);

        if ((emailAttempts?.count ?? 0) >= maxAttempts || (ipAttempts?.count ?? 0) >= maxAttempts) {
          await logAudit(null, 'auth.login_rate_limited', 'account', email, undefined, { ipAddress, result: 'failure' });
          return null;
        }

        const user = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            image: users.image,
            passwordHash: users.passwordHash,
            status: users.status,
            roleId: users.roleId,
            mfaSecret: users.mfaSecret,
            mfaEnabled: users.mfaEnabled,
            mfaRequired: users.mfaRequired,
            mfaRecoveryCodes: users.mfaRecoveryCodes,
            sessionVersion: users.sessionVersion,
          })
          .from(users)
          .where(eq(users.email, email))
          .get();

        if (!user || user.status !== "active" || !verifyPassword(password, user.passwordHash)) {
          await recordFailedLogin(email, ipAddress, now);
          return null;
        }
        if (user.mfaRequired && !user.mfaEnabled) {
          await recordFailedLogin(email, ipAddress, now, 'auth.mfa_required');
          return null;
        }
        if (user.mfaEnabled) {
          let validTotp = false;
          try {
            validTotp = user.mfaSecret ? verifyTotp(decryptTotpSecret(user.mfaSecret), String(credentials?.otp ?? '')) : false;
          } catch {}
          const remainingRecoveryCodes = validTotp ? null : consumeRecoveryCode(user.mfaRecoveryCodes, String(credentials?.otp ?? ''));
          if (!validTotp && !remainingRecoveryCodes) {
            await recordFailedLogin(email, ipAddress, now, 'auth.mfa_failed');
            return null;
          }
          if (remainingRecoveryCodes) await db.update(users).set({ mfaRecoveryCodes: JSON.stringify(remainingRecoveryCodes), updatedAt: now }).where(eq(users.id, user.id));
        }

        await db.delete(loginAttempts).where(eq(loginAttempts.identifier, email));
        await logAudit(user.id, 'auth.login_succeeded', 'session', user.id, undefined, { ipAddress });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          roleId: user.roleId,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.roleId = user.roleId;
        token.sessionVersion = user.sessionVersion ?? 0;
        return token;
      }
      if (!token.id) return null;
      const currentUser = await db.select({ status: users.status, sessionVersion: users.sessionVersion }).from(users).where(eq(users.id, String(token.id))).get();
      if (!currentUser || currentUser.status !== 'active' || (currentUser.sessionVersion ?? 0) !== (token.sessionVersion ?? 0)) return null;
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id);
        session.user.roleId = typeof token.roleId === "string" ? token.roleId : null;
      }
      return session;
    },
  },
});
