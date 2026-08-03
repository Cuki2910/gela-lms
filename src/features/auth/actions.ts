"use server";

import { createHash } from "node:crypto";
import { eq, and, isNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";

import { signIn, signOut } from "@/server/auth/auth";
import { db } from "@/server/db";
import { users } from "@/server/db/schema/users";
import { passwordResets } from "@/server/db/schema/password_resets";
import { hashPassword, generateId, generateToken } from "@/lib/crypto";

// ── Login ───────────────────────────────────────────────

import { sendEmailVerification } from '@/features/auth/email-verification';
import { sendEmail } from '@/server/email/send-email';
import { requireUser } from '@/server/auth/session';
import { logAudit } from '@/server/audit/log';
import { redirectWithActionError } from '@/server/audit/action-error';
import { createRecoveryCodes, createTotpSecret, decryptTotpSecret, encryptTotpSecret, hashRecoveryCodes, verifyTotp } from '@/server/auth/totp';

export async function loginAction(formData: FormData) {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const otp = String(formData.get('otp') ?? '').trim();
  const locale = formData.get('locale') === 'en-US' ? 'en-US' : 'vi-VN';
  const loginPath = locale === 'en-US' ? '/login?lang=en' : '/login';

  if (!username || !password) {
    redirect(`${loginPath}${loginPath.includes('?') ? '&' : '?'}error=1`);
  }

  const url = await signIn("credentials", {
    username,
    password,
    otp,
    redirect: false,
    redirectTo: "/",
  });
  if (String(url).includes("error=")) {
    redirect(`${loginPath}${loginPath.includes('?') ? '&' : '?'}error=1`);
  }

  redirect("/");
}

// ── Logout ──────────────────────────────────────────────

export async function registerAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const otp = String(formData.get('otp') ?? '').replace(/\s/g, '');
  const confirm = String(formData.get("confirm") ?? "");
  const locale = formData.get('locale') === 'en-US' ? 'en-US' : 'vi-VN';
  const registerPath = locale === 'en-US' ? '/register?lang=en' : '/register';

  if (!name || !email || !email.includes("@") || password.length < 6) {
    return redirectWithActionError(null, registerPath, 'validation', 'auth.registration_failed');
  }

  if (password !== confirm) {
    return redirectWithActionError(null, registerPath, 'mismatch', 'auth.registration_failed');
  }

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).get();
  if (existing) {
    return redirectWithActionError(null, registerPath, 'exists', 'auth.registration_failed');
  }

  const userId = generateId();
  await db.insert(users).values({
    id: userId,
    name,
    email,
    passwordHash: hashPassword(password),
    roleId: "student",
    status: "active",
  });
  await sendEmailVerification(userId, email);

  await signIn("credentials", {
    username: email,
    password,
    otp,
    redirect: false,
  });

  redirect("/");
}

export async function logoutAction() {
  const user = await requireUser();
  await logAudit(user.id, 'auth.logout', 'session', user.id);
  await signOut({ redirectTo: "/login" });
}

export async function revokeAllSessionsAction() {
  const user = await requireUser();
  await db.update(users).set({ sessionVersion: sql`coalesce(${users.sessionVersion}, 0) + 1`, updatedAt: new Date() }).where(eq(users.id, user.id));
  await logAudit(user.id, 'auth.sessions_revoked', 'session', user.id);
  await signOut({ redirectTo: '/login' });
}

export async function startMfaSetupAction() {
  const user = await requireUser();
  await db.update(users).set({ mfaSecret: encryptTotpSecret(createTotpSecret()), mfaEnabled: false, mfaRecoveryCodes: null, mfaRecoveryCodesPreview: null, updatedAt: new Date() }).where(eq(users.id, user.id));
  redirect('/profile?mfa=setup');
}

export async function enableMfaAction(formData: FormData) {
  const user = await requireUser();
  const otp = String(formData.get('otp') ?? '');
  const row = await db.select({ mfaSecret: users.mfaSecret }).from(users).where(eq(users.id, user.id)).get();
  if (!row?.mfaSecret || !verifyTotp(decryptTotpSecret(row.mfaSecret), otp)) redirect('/profile?mfa=invalid');
  const recoveryCodes = createRecoveryCodes();
  await db.update(users).set({
    mfaEnabled: true,
    mfaRecoveryCodes: JSON.stringify(hashRecoveryCodes(recoveryCodes)),
    mfaRecoveryCodesPreview: encryptTotpSecret(JSON.stringify(recoveryCodes)),
    updatedAt: new Date(),
  }).where(eq(users.id, user.id));
  redirect('/profile?mfa=recovery');
}

export async function regenerateRecoveryCodesAction() {
  const user = await requireUser();
  const row = await db.select({ mfaEnabled: users.mfaEnabled }).from(users).where(eq(users.id, user.id)).get();
  if (!row?.mfaEnabled) redirect('/profile');
  const recoveryCodes = createRecoveryCodes();
  await db.update(users).set({
    mfaRecoveryCodes: JSON.stringify(hashRecoveryCodes(recoveryCodes)),
    mfaRecoveryCodesPreview: encryptTotpSecret(JSON.stringify(recoveryCodes)),
    updatedAt: new Date(),
  }).where(eq(users.id, user.id));
  redirect('/profile?mfa=recovery');
}

export async function acknowledgeRecoveryCodesAction() {
  const user = await requireUser();
  await db.update(users).set({ mfaRecoveryCodesPreview: null, updatedAt: new Date() }).where(eq(users.id, user.id));
  redirect('/profile');
}

// ── Forgot Password ─────────────────────────────────────

export async function forgotPasswordAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const locale = formData.get('locale') === 'en-US' ? 'en-US' : 'vi-VN';
  const forgotPath = locale === 'en-US' ? '/forgot-password?lang=en' : '/forgot-password';

  // Always show success to prevent email enumeration
  if (!email) {
    redirect(`${forgotPath}${forgotPath.includes('?') ? '&' : '?'}sent=1`);
  }

  const user = await db.select().from(users).where(eq(users.email, email)).get();

  if (user) {
    const token = generateToken();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const id = generateId();

    await db.insert(passwordResets).values({
      id,
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60), // 1 hour
    });

    const origin = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
    const isEnglish = user.locale === 'en-US';
    await sendEmail({
      to: email,
      subject: isEnglish ? 'Reset your GELA password' : 'Đặt lại mật khẩu GELA',
      text: isEnglish ? `Reset your password: ${origin}/reset-password/${token}?lang=en` : `Đặt lại mật khẩu: ${origin}/reset-password/${token}`,
    });
    await logAudit(user.id, 'auth.password_reset_requested', 'user', user.id);
  }

  redirect(`${forgotPath}${forgotPath.includes('?') ? '&' : '?'}sent=1`);
}

// ── Reset Password ──────────────────────────────────────

export async function resetPasswordAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const locale = formData.get('locale') === 'en-US' ? 'en-US' : 'vi-VN';
  const resetPath = `/reset-password/${token}${locale === 'en-US' ? '?lang=en' : ''}`;

  if (!token || !password || password.length < 6) {
    redirect(`${resetPath}${resetPath.includes('?') ? '&' : '?'}error=invalid`);
  }

  if (password !== confirm) {
    redirect(`${resetPath}${resetPath.includes('?') ? '&' : '?'}error=mismatch`);
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");

  const reset = await db
    .select()
    .from(passwordResets)
    .where(and(eq(passwordResets.tokenHash, tokenHash), isNull(passwordResets.usedAt)))
    .get();

  if (!reset || reset.expiresAt < new Date()) {
    redirect(`${resetPath}${resetPath.includes('?') ? '&' : '?'}error=expired`);
  }

  // Update password
  await db.update(users)
    .set({ passwordHash: hashPassword(password), mustChangePassword: true, sessionVersion: sql`coalesce(${users.sessionVersion}, 0) + 1`, updatedAt: new Date() })
    .where(eq(users.id, reset.userId));

  // Mark token as used
  await db.update(passwordResets)
    .set({ usedAt: new Date() })
    .where(eq(passwordResets.id, reset.id));
  await logAudit(reset.userId, 'auth.password_reset_completed', 'password_reset', reset.id);

  redirect(locale === 'en-US' ? '/login?lang=en&reset=1' : '/login?reset=1');
}
