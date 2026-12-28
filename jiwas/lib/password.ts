import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
export function hashPassword(p: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(p, salt, 64).toString('hex')}`;
}
export function checkPassword(p: string, stored: string) {
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(p, salt, 64));
}
