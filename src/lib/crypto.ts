import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, passwordHash: string | null): boolean {
  if (!passwordHash) return false;
  const [salt, storedHash] = passwordHash.split(":");
  if (!salt || !storedHash) return false;
  const suppliedHash = scryptSync(password, salt, 64);
  const storedBuffer = Buffer.from(storedHash, "hex");
  return storedBuffer.length === suppliedHash.length && timingSafeEqual(storedBuffer, suppliedHash);
}

export function generateId(): string {
  return randomBytes(16).toString("hex");
}

export function generateToken(): string {
  return randomBytes(32).toString("hex");
}
