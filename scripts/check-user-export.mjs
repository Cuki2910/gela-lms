import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [route, query, page] = await Promise.all([
  readFile('src/app/api/users/export/route.ts', 'utf8'),
  readFile('src/features/users/queries.ts', 'utf8'),
  readFile('src/app/(dashboard)/admin/users/page.tsx', 'utf8'),
]);
assert.match(route, /url\.searchParams\.get\('role'\)/);
assert.match(route, /url\.searchParams\.get\('status'\)/);
assert.match(route, /url\.searchParams\.getAll\('columns'\)/);
assert.match(route, /hasScopedCapability\('user\.read'\)/);
assert.match(query, /filters\.roleId \? eq\(users\.roleId, filters\.roleId\)/);
assert.match(query, /filters\.status \? eq\(users\.status, filters\.status\)/);
assert.match(page, /action="\/api\/users\/export" method="get"/);
console.log('user export checks passed');
