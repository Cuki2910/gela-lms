import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

process.env.AUTH_SECRET = 'test-provider-secret';
const { decryptSecret, encryptSecret } = await import('../src/server/crypto/secrets.ts');
const encrypted = encryptSecret('provider-token');
assert.notEqual(encrypted, 'provider-token');
assert.equal(decryptSecret(encrypted), 'provider-token');

const [schema, actions, page] = await Promise.all([
  readFile('src/server/db/schema/calendar.ts', 'utf8'),
  readFile('src/features/calendar/provider-actions.ts', 'utf8'),
  readFile('src/app/(dashboard)/admin/virtual-providers/page.tsx', 'utf8'),
]);
assert.match(schema, /credentialEncrypted: text\('credential_encrypted'\)/);
assert.match(actions, /encryptSecret\(parsed\.data\.credential\)/);
assert.match(actions, /decryptSecret\(provider\.credentialEncrypted\)/);
assert.match(actions, /authorization: `Bearer \$\{credential\}`/);
assert.match(page, /type="password"/);
console.log('virtual provider checks passed');
