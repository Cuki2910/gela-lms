import "server-only";

import { eq, isNull, desc } from "drizzle-orm";
import { db } from "@/server/db";
import { users } from "@/server/db/schema/users";

export async function getUsers() {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      roleId: users.roleId,
      status: users.status,
      phone: users.phone,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(isNull(users.deletedAt))
    .orderBy(desc(users.createdAt))
    .all();
}

export function getUserById(id: string) {
  return db.query.users.findFirst({
    where: eq(users.id, id),
  });
}
