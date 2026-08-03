import assert from 'node:assert/strict';

import { getClientIp } from '../src/server/auth/client-ip.ts';

assert.equal(getClientIp(new Headers()), 'unknown');
assert.equal(getClientIp(new Headers({ 'x-real-ip': '2001:db8::7' })), '2001:db8::7');
assert.equal(getClientIp(new Headers({ 'x-forwarded-for': '203.0.113.7, 198.51.100.4' })), '203.0.113.7');
assert.equal(getClientIp(new Headers({ 'x-forwarded-for': 'not-an-ip' })), 'unknown');

console.log('client IP checks passed');
