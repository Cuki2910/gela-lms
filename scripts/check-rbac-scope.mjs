import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync("src/server/auth/authorization.ts", "utf8");
const roleActions = readFileSync("src/features/roles/actions.ts", "utf8");

for (const scope of ["course", "group", "class", "user"]) {
  assert.match(source, new RegExp(`scopeType === "${scope}"`));
}
assert.match(source, /courseGroups\.courseId/);
assert.match(source, /homerooms\.campusId/);
assert.match(source, /users\.campusId/);
assert.match(source, /scopedGrants\.some\(\(grant\) => grant\.denied\)/);
assert.match(source, /scopeCondition\(userRoleAssignments, candidate\)/);
assert.match(roleActions, /createRoleAction/);
assert.match(roleActions, /copyRoleAction/);
assert.match(roleActions, /setRoleCapabilityAction/);
assert.match(roleActions, /assignUserRoleAction/);
assert.match(roleActions, /requireCapability\('role\.manage'\)/);
