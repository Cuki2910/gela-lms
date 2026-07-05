import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/server/db";
import { users } from "@/server/db/schema/users";

const SESSION_COOKIE = "gela_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;
const SECRET = process.env.AUTH_SECRET ?? "gela-local-dev-secret";

function sign(value: string) {
  return createHmac("sha256", SECRET).update(value).digest("base64url");
}

function seal(userId: string) {
  const payload = Buffer.from(JSON.stringify({ userId })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function unseal(value?: string) {
  if (!value) return null;

  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;

  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { userId?: string };
  } catch {
    return null;
  }
}

export async function createSession(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, seal(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const session = unseal(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session?.userId) return null;

  return db.query.users.findFirst({
    where: eq(users.id, session.userId),
  });
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

const ROLE_HIERARCHY: Record<string, number> = {
  admin: 40,
  manager: 30,
  teacher: 20,
  student: 10,
  parent: 10,
};

/** Require the current user to have at least the given role level */
export async function requireRole(minRole: string) {
  const user = await requireUser();
  const userLevel = ROLE_HIERARCHY[user.roleId ?? ""] ?? 0;
  const requiredLevel = ROLE_HIERARCHY[minRole] ?? 0;
  if (userLevel < requiredLevel) {
    redirect("/");
  }
  return user;
}

/** Check if user has at least the given role (no redirect) */
export function hasRole(user: SessionUser, minRole: string): boolean {
  const userLevel = ROLE_HIERARCHY[user.roleId ?? ""] ?? 0;
  const requiredLevel = ROLE_HIERARCHY[minRole] ?? 0;
  return userLevel >= requiredLevel;
}
