import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [page, route] = await Promise.all([
  readFile(new URL("../src/app/(dashboard)/admin/audit/page.tsx", import.meta.url), "utf8"),
  readFile(new URL("../src/app/api/audit/export/route.ts", import.meta.url), "utf8"),
]);

assert.match(page, /requireCapability\(["']audit\.read["']\)/);
assert.match(route, /hasCapability\(["']audit\.read["']\)/);
assert.match(page, /const exportHref = `\/api\/audit\/export/);
assert.match(route, /const filterSchema = z\.object/);
assert.match(route, /validation_error/);
console.log("audit authorization checks passed");