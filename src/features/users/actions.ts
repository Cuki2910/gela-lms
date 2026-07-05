"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/server/db";
import { users } from "@/server/db/schema/users";
import { requireRole, requireUser } from "@/server/auth/session";
import { hashPassword, generateId } from "@/lib/crypto";

export async function createUserAction(formData: FormData) {
  await requireRole("admin");

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const roleId = String(formData.get("roleId") ?? "student");

  if (!name || !email || !password || password.length < 6) {
    redirect("/admin/users?error=validation");
  }

  const existing = await db.select().from(users).where(eq(users.email, email)).get();
  if (existing) {
    redirect("/admin/users?error=exists");
  }

  const id = generateId();
  await db.insert(users).values({
    id,
    name,
    email,
    passwordHash: hashPassword(password),
    roleId,
    status: "active",
  });

  redirect("/admin/users?created=1");
}

export async function updateUserAction(formData: FormData) {
  const currentUser = await requireUser();
  const targetId = String(formData.get("userId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  if (!targetId || !name) return;

  const isAdmin = currentUser.roleId === "admin" || currentUser.roleId === "manager";
  const isSelf = currentUser.id === targetId;

  if (!isAdmin && !isSelf) redirect("/");

  const updates: Record<string, unknown> = { name, phone, updatedAt: new Date() };

  // Only admin can change role and status
  if (isAdmin && !isSelf) {
    const roleId = formData.get("roleId");
    const status = formData.get("status");
    if (roleId) updates.roleId = String(roleId);
    if (status) updates.status = String(status);
  }

  // Password change
  const newPassword = String(formData.get("newPassword") ?? "");
  if (newPassword && newPassword.length >= 6) {
    updates.passwordHash = hashPassword(newPassword);
  }

  await db.update(users).set(updates).where(eq(users.id, targetId));

  if (isSelf) redirect("/profile");
  redirect("/admin/users");
}

export async function deleteUserAction(formData: FormData) {
  await requireRole("admin");
  const targetId = String(formData.get("userId") ?? "");
  if (!targetId) return;

  // Soft delete
  await db.update(users)
    .set({ deletedAt: new Date(), status: "suspended" })
    .where(eq(users.id, targetId));

  redirect("/admin/users");
}
