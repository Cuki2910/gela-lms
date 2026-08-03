import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync("src/app/api/v1/courses/route.ts", "utf8");
assert.match(source, /campusFiltered\.map\(\(course\) => hasCapability\('course\.read', course\.id\)\)/);
assert.match(source, /campusFiltered\.length > 0 && scoped\.length === 0/);
assert.doesNotMatch(source, /courses\.length === 0 && !await hasCapability/);