import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const roleUi = readFileSync("src/features/role-ui.ts", "utf8");
const layout = readFileSync("src/app/(dashboard)/layout.tsx", "utf8");
const seed = readFileSync("src/server/db/seed.ts", "utf8");

for (const route of ["/courses", "/gradebook", "/notifications", "/admin/users", "/admin/units", "/admin/homerooms", "/admin/reports", "/admin/audit"]) {
  assert(roleUi.includes(`href: '${route}'`) || roleUi.includes(`href: "${route}"`), `Missing demo route: ${route}`);
}
for (const hiddenRoute of ["/messages", "/admin/roles", "/admin/virtual-providers", "/admin/operations", "/admin/live-classes"]) {
  assert(!roleUi.includes(`href: "${hiddenRoute}"`), `Extended route remains visible: ${hiddenRoute}`);
}
assert(layout.includes('href="/notifications"'), "Notification control must be a working link");
for (const fixture of ["demo.admin@gela.edu.vn", "demo.john@gela.edu.vn", "demo.khang@gela.edu.vn", "demo.parent@gela.edu.vn", "english-1", "assign-1", "parent-link-1"]) {
  assert(seed.includes(fixture), `Missing demo fixture: ${fixture}`);
}
console.log("Demo flow guard passed");
