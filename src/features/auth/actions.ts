"use server";

import { createHash } from "node:crypto";
import { eq, and, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/server/db";
import { users } from "@/server/db/schema/users";
import { passwordResets } from "@/server/db/schema/password_resets";
import { createSession, destroySession } from "@/server/auth/session";
import { hashPassword, verifyPassword, generateId, generateToken } from "@/lib/crypto";

// ── Login ───────────────────────────────────────────────

export async function loginAction(formData: FormData) {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    redirect("/login?error=1");
  }

  const email = username.includes("@") ? username : `${username}@gela.edu.vn`;
  const user = await db.select().from(users).where(eq(users.email, email)).get();

  if (!user || user.status !== "active" || !verifyPassword(password, user.passwordHash)) {
    redirect("/login?error=1");
  }

  await createSession(user.id);
  redirect("/");
}

// ── Logout ──────────────────────────────────────────────

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

// ── Forgot Password ─────────────────────────────────────

export async function forgotPasswordAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  // Always show success to prevent email enumeration
  if (!email) {
    redirect("/forgot-password?sent=1");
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

    // ponytail: log token to console for dev, replace with Resend email when ready
    console.log(`\n🔑 Password reset token for ${email}: ${token}\n   Reset URL: /reset-password/${token}\n`);
  }

  redirect("/forgot-password?sent=1");
}

// ── Reset Password ──────────────────────────────────────

export async function resetPasswordAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!token || !password || password.length < 6) {
    redirect(`/reset-password/${token}?error=invalid`);
  }

  if (password !== confirm) {
    redirect(`/reset-password/${token}?error=mismatch`);
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");

  const reset = await db
    .select()
    .from(passwordResets)
    .where(and(eq(passwordResets.tokenHash, tokenHash), isNull(passwordResets.usedAt)))
    .get();

  if (!reset || reset.expiresAt < new Date()) {
    redirect(`/reset-password/${token}?error=expired`);
  }

  // Update password
  await db.update(users)
    .set({ passwordHash: hashPassword(password), updatedAt: new Date() })
    .where(eq(users.id, reset.userId));

  // Mark token as used
  await db.update(passwordResets)
    .set({ usedAt: new Date() })
    .where(eq(passwordResets.id, reset.id));

  redirect("/login?reset=1");
}
