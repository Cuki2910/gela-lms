import { isIP } from 'node:net';

export function getClientIp(headers: Headers) {
  const forwardedIp = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = headers.get('x-real-ip')?.trim();
  const candidate = forwardedIp || realIp;

  return candidate && isIP(candidate) ? candidate : 'unknown';
}
