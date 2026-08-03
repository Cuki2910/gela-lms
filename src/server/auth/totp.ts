import { createCipheriv, createDecipheriv, createHmac, createHash, randomBytes } from 'node:crypto';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(input: Buffer) {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of input) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return bits > 0 ? `${output}${alphabet[(value << (5 - bits)) & 31]}` : output;
}

function base32Decode(input: string) {
  let bits = 0;
  let value = 0;
  const output: number[] = [];
  for (const char of input.replace(/\s|=/g, '').toUpperCase()) {
    const index = alphabet.indexOf(char);
    if (index < 0) throw new Error('Invalid TOTP secret');
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(output);
}

function encryptionKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error('AUTH_SECRET is required.');
  return createHash('sha256').update(secret).digest();
}

export function createTotpSecret() {
  return base32Encode(randomBytes(20));
}

export function encryptTotpSecret(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  return `${iv.toString('base64url')}.${Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]).toString('base64url')}.${cipher.getAuthTag().toString('base64url')}`;
}

export function decryptTotpSecret(value: string) {
  const [iv, data, tag] = value.split('.');
  if (!iv || !data || !tag) throw new Error('Invalid encrypted TOTP secret');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
}

export function verifyTotp(secret: string, code: string, now = Date.now()) {
  if (!/^\d{6}$/.test(code)) return false;
  const key = base32Decode(secret);
  return [-1, 0, 1].some((offset) => {
    const counter = Math.floor(now / 30_000) + offset;
    if (counter < 0) return false;
    const counterBuffer = Buffer.alloc(8);
    counterBuffer.writeBigUInt64BE(BigInt(counter));
    const digest = createHmac('sha1', key).update(counterBuffer).digest();
    const index = digest[digest.length - 1] & 15;
    const value = ((digest[index] & 127) << 24) | (digest[index + 1] << 16) | (digest[index + 2] << 8) | digest[index + 3];
    return String(value % 1_000_000).padStart(6, '0') === code;
  });
}

export function createRecoveryCodes(count = 10) {
  return Array.from({ length: count }, () => randomBytes(6).toString('hex').toUpperCase());
}

export function hashRecoveryCodes(codes: string[]) {
  return codes.map((code) => createHash('sha256').update(code).digest('hex'));
}

export function consumeRecoveryCode(storedCodes: string | null, code: string) {
  let hashes: string[];
  try {
    const parsed: unknown = JSON.parse(storedCodes ?? '[]');
    if (!Array.isArray(parsed) || !parsed.every((value) => typeof value === 'string')) return null;
    hashes = parsed;
  } catch {
    return null;
  }
  const candidate = createHash('sha256').update(code.trim().toUpperCase()).digest('hex');
  const index = hashes.indexOf(candidate);
  return index < 0 ? null : hashes.filter((_, currentIndex) => currentIndex !== index);
}
