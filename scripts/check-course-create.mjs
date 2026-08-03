import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [schema, actions, page, coreImport, legacyMigration, api] = await Promise.all([
  readFile('src/server/db/schema/courses.ts', 'utf8'),
  readFile('src/features/courses/actions.ts', 'utf8'),
  readFile('src/app/(dashboard)/courses/new/page.tsx', 'utf8'),
  readFile('src/features/imports/core-imports.ts', 'utf8'),
  readFile('src/features/migrations/actions.ts', 'utf8'),
  readFile('src/app/api/v1/courses/route.ts', 'utf8'),
]);
assert.match(schema, /code: text\("code"\)/);
assert.match(schema, /courses_code_unique/);
assert.match(actions, /const code = String\(formData\.get\('code'\)/);
assert.match(actions, /\^\[A-Z0-9\]\[A-Z0-9-\]\{2,31\}\$/);
assert.match(actions, /eq\(courses\.code, code\)/);
assert.match(actions, /startDate,\s*endDate,/);
assert.match(page, /name="code"/);
assert.match(page, /name="startDate"/);
assert.match(page, /name="endDate"/);
assert.match(coreImport, /code: `IMPORT-\$\{generateId\(\)\.slice\(0, 12\)\.toUpperCase\(\)\}`/);
assert.match(legacyMigration, /code: `MIG-\$\{courseId\.slice\(0, 12\)\.toUpperCase\(\)\}`/);
assert.match(api, /code: course\.code/);
console.log('course create checks passed');
