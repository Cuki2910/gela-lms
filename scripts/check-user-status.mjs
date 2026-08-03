import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [actions, auth, session, page] = await Promise.all([
  readFile('src/features/users/actions.ts', 'utf8'),
  readFile('src/server/auth/auth.ts', 'utf8'),
  readFile('src/server/auth/session.ts', 'utf8'),
  readFile('src/app/(dashboard)/admin/users/page.tsx', 'utf8'),
]);
assert.match(actions, /z\.enum\(\['pending', 'active', 'suspended', 'archived', 'graduated', 'left'\]\)/);
assert.match(actions, /setUserStatusAction/);
assert.match(actions, /sessionVersion: sql`coalesce\(\$\{users\.sessionVersion\}, 0\) \+ 1`/);
assert.match(actions, /user\.status_changed/);
assert.match(auth, /user\.status !== "active"/);
assert.match(session, /user\.status !== "active"/);
assert.match(page, /action=\{setUserStatusAction\}/);
console.log('user status checks passed');
