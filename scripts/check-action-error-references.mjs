import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [userActions, usersPage] = await Promise.all([
  readFile(new URL('../src/features/users/actions.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/app/(dashboard)/admin/users/page.tsx', import.meta.url), 'utf8'),
]);

assert.match(userActions, /redirectWithActionError\(admin\.id, '\/admin\/users', 'validation'/);
assert.match(userActions, /redirectWithActionError\(actor\.id, '\/admin\/users', 'import'/);
assert.match(usersPage, /<ActionError code=\{error\} locale=\{actor\.locale\} reference=\{ref\}/);
console.log('action error reference checks passed');
