import "server-only";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { auth } from "@/server/auth/auth";
import { db } from "@/server/db";
import { users } from "@/server/db/schema/users";

export async function getCurrentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      image: users.image,
      phone: users.phone,
      locale: users.locale,
      timezone: users.timezone,
      status: users.status,
      roleId: users.roleId,
      mustChangePassword: users.mustChangePassword,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(eq(users.id, session.user.id))
    .get();
  if (!user || user.status !== "active") return null;

  return user;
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

export async function requireAnyRole(roles: string[]) {
  const user = await requireUser();
  if (!roles.includes(user.roleId ?? "")) redirect("/");
  return user;
}

/** Check if user has at least the given role (no redirect) */
export function hasRole(user: SessionUser, minRole: string): boolean {
  const userLevel = ROLE_HIERARCHY[user.roleId ?? ""] ?? 0;
  const requiredLevel = ROLE_HIERARCHY[minRole] ?? 0;
  return userLevel >= requiredLevel;
}
