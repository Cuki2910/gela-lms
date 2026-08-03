import assert from 'node:assert/strict';

process.env.AUTH_SECRET ??= 'test-auth-secret';

import { consumeRecoveryCode, createRecoveryCodes, createTotpSecret, decryptTotpSecret, encryptTotpSecret, hashRecoveryCodes, verifyTotp } from '../src/server/auth/totp.ts';

const secret = createTotpSecret();
assert.equal(decryptTotpSecret(encryptTotpSecret(secret)), secret);
assert.equal(verifyTotp('JBSWY3DPEHPK3PXP', '282760', 0), true);
assert.equal(verifyTotp('JBSWY3DPEHPK3PXP', '000000', 0), false);

const recoveryCodes = createRecoveryCodes(2);
assert.equal(recoveryCodes.length, 2);
const storedRecoveryCodes = JSON.stringify(hashRecoveryCodes(recoveryCodes));
assert.equal(consumeRecoveryCode(storedRecoveryCodes, recoveryCodes[0]).length, 1);
assert.equal(consumeRecoveryCode(storedRecoveryCodes, 'INVALID'), null);

console.log('TOTP checks passed');
