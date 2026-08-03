import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [queries, page] = await Promise.all([
  readFile('src/features/calendar/admin-queries.ts', 'utf8'),
  readFile('src/app/(dashboard)/admin/live-classes/page.tsx', 'utf8'),
]);
assert.match(queries, /export async function getFilteredAdminLiveClasses/);
assert.match(queries, /filters\.courseId/);
assert.match(queries, /filters\.teacherId/);
assert.match(queries, /filters\.providerId/);
assert.match(queries, /filters\.from/);
assert.match(queries, /filters\.to/);
assert.match(page, /name="courseId"/);
assert.match(page, /name="teacherId"/);
assert.match(page, /name="providerId"/);
assert.match(page, /name="from"/);
assert.match(page, /name="to"/);
console.log('live class report checks passed');
