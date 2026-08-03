import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [actions, page] = await Promise.all([
  readFile('src/features/users/actions.ts', 'utf8'),
  readFile('src/app/(dashboard)/profile/page.tsx', 'utf8'),
]);
assert.match(actions, /const isSelf = currentUser\.id === targetId/);
assert.match(actions, /verifyPassword\(currentPassword, targetUser\?\.passwordHash \?\? null\)/);
assert.match(actions, /!targetUser\?\.mustChangePassword/);
assert.match(actions, /user\.profile_updated/);
assert.match(page, /name="currentPassword"/);
assert.match(page, /autoComplete="current-password"/);
assert.match(page, /emailLocked/);
console.log('profile security checks passed');
