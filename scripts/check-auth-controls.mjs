import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const auth = readFileSync('src/server/auth/auth.ts', 'utf8');
const operations = readFileSync('src/features/operations/actions.ts', 'utf8');
const session = readFileSync('src/server/auth/session.ts', 'utf8');
const userActions = readFileSync('src/features/users/actions.ts', 'utf8');
const secret = readFileSync('src/server/auth/secret.ts', 'utf8');

assert.match(secret, /AUTH_SECRET is required/);
assert.doesNotMatch(auth, /gela-local-dev-secret/);
assert.match(auth, /username\.includes\("@"\) \? username : `\$\{username\}@gela\.edu\.vn`/);
assert.match(auth, /if \(!user \|\| user\.status !== "active" \|\| !verifyPassword\(password, user\.passwordHash\)\) \{/);
assert.match(auth, /return null;/);
assert.match(auth, /appSettings\.key, "auth_login_max_attempts"/);
assert.match(auth, /appSettings\.key, "auth_login_window_seconds"/);
assert.match(auth, /eq\(loginAttempts\.identifier, email\)/);
assert.match(auth, /eq\(loginAttempts\.ipAddress, ipAddress\)/);
assert.match(auth, /auth\.login_rate_limited/);
assert.match(auth, /session: \{ strategy: "jwt", maxAge: sessionIdleSeconds/);
assert.match(auth, /currentUser\.sessionVersion \?\? 0\) !== \(token\.sessionVersion \?\? 0\)/);
assert.match(operations, /auth_login_max_attempts/);
assert.match(operations, /auth_login_window_seconds/);
assert.match(session, /mustChangePassword: users\.mustChangePassword/);
assert.match(readFileSync('src/app/(dashboard)/layout.tsx', 'utf8'), /user\.mustChangePassword && pathname !== '\/profile'/);
assert.match(userActions, /if \(isSelf\) updates\.mustChangePassword = false/);
assert.match(userActions, /sessionVersion.*\+ 1/);

console.log('auth control checks passed');
