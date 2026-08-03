import "server-only";

import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { academicUnits } from "@/server/db/schema/academic_units";
import { courses, courseGroups } from "@/server/db/schema/courses";
import { homerooms } from "@/server/db/schema/homerooms";
import { roleCapabilities, userRoleAssignments } from "@/server/db/schema/roles";
import { users } from "@/server/db/schema/users";

const builtInCapabilities: Record<string, string[]> = {
  admin: ["*"],
  manager: ["report.read", "user.read", "course.read", "assignment.read", "live_class.read"],
  teacher: ["course.create"],
  student: [],
  parent: ["parent.read"],
};

export type ScopeType = "system" | "organization" | "category" | "course" | "class" | "group" | "user";

type ScopeCandidate = { scopeType: ScopeType; scopeIds: string[] };

async function getOrganizationScopeIds(scopeId?: string) {
  if (!scopeId) return [];
  const ids = [scopeId];
  let parentId = (await db.select({ parentId: academicUnits.parentId }).from(academicUnits).where(eq(academicUnits.id, scopeId)).get())?.parentId;
  for (let depth = 0; parentId && depth < 8; depth += 1) {
    ids.push(parentId);
    parentId = (await db.select({ parentId: academicUnits.parentId }).from(academicUnits).where(eq(academicUnits.id, parentId)).get())?.parentId;
  }
  return ids;
}

async function getScopeCandidates(scopeType: ScopeType, scopeId?: string): Promise<ScopeCandidate[]> {
  if (scopeType === "system" || !scopeId) return [];
  const candidates: ScopeCandidate[] = [{ scopeType, scopeIds: scopeType === "organization" ? await getOrganizationScopeIds(scopeId) : [scopeId] }];
  let campusId: string | null | undefined;

  if (scopeType === "course") {
    campusId = (await db.select({ campusId: courses.campusId }).from(courses).where(eq(courses.id, scopeId)).get())?.campusId;
  } else if (scopeType === "group") {
    const group = await db.select({ courseId: courseGroups.courseId }).from(courseGroups).where(eq(courseGroups.id, scopeId)).get();
    if (group) {
      candidates.push({ scopeType: "course", scopeIds: [group.courseId] });
      campusId = (await db.select({ campusId: courses.campusId }).from(courses).where(eq(courses.id, group.courseId)).get())?.campusId;
    }
  } else if (scopeType === "class") {
    campusId = (await db.select({ campusId: homerooms.campusId }).from(homerooms).where(eq(homerooms.id, scopeId)).get())?.campusId;
  } else if (scopeType === "user") {
    campusId = (await db.select({ campusId: users.campusId }).from(users).where(eq(users.id, scopeId)).get())?.campusId;
  }

  if (campusId) candidates.push({ scopeType: "organization", scopeIds: await getOrganizationScopeIds(campusId) });
  return candidates;
}

function scopeCondition(table: typeof userRoleAssignments | typeof roleCapabilities, candidate: ScopeCandidate) {
  return and(
    eq(table.scopeType, candidate.scopeType),
    candidate.scopeIds.length ? inArray(table.scopeId, candidate.scopeIds) : isNull(table.scopeId),
  );
}

export async function hasScopedCapability(capability: string, scopeType: ScopeType = "system", scopeId?: string) {
  const user = await getCurrentUser();
  if (!user) return false;
  const candidates = await getScopeCandidates(scopeType, scopeId);
  const assignmentScopes = candidates.map((candidate) => scopeCondition(userRoleAssignments, candidate));
  const assignments = await db.select({ roleId: userRoleAssignments.roleId }).from(userRoleAssignments).where(and(
    eq(userRoleAssignments.userId, user.id),
    or(eq(userRoleAssignments.scopeType, "system"), ...assignmentScopes),
  )).all();
  const roleIds = [...new Set([user.roleId, ...assignments.map((assignment) => assignment.roleId)].filter((roleId): roleId is string => Boolean(roleId)))];
  if (roleIds.length === 0) return false;

  const grants = await db.select().from(roleCapabilities).where(and(
    inArray(roleCapabilities.roleId, roleIds),
    or(eq(roleCapabilities.capability, capability), eq(roleCapabilities.capability, "*")),
  )).all();
  const scopedGrants = grants.filter((grant) => grant.scopeType === "system" || candidates.some((candidate) => grant.scopeType === candidate.scopeType && candidate.scopeIds.includes(grant.scopeId ?? "")));
  if (scopedGrants.some((grant) => grant.denied)) return false;
  if (roleIds.some((roleId) => (builtInCapabilities[roleId] ?? []).includes("*") || (builtInCapabilities[roleId] ?? []).includes(capability))) return true;
  return scopedGrants.length > 0;
}

export function hasCapability(capability: string, courseId?: string) {
  return hasScopedCapability(capability, courseId ? "course" : "system", courseId);
}

export async function requireCapability(capability: string, scopeId?: string) {
  if (!await hasCapability(capability, scopeId)) redirect("/");
}

export async function requireScopedCapability(capability: string, scopeType: ScopeType, scopeId?: string) {
  if (!await hasScopedCapability(capability, scopeType, scopeId)) redirect("/");
}
