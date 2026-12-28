import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash, randomBytes } from 'node:crypto';
import { q, one } from './db';

export type User = { id: number; name: string; email: string; phone: string; role: string; address: string; city: string; state: string; pincode: string };
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export async function startSession(userId: number) {
  const token = randomBytes(32).toString('hex');
  await q(`insert into sessions values($1,$2,now()+interval '30 days')`, [sha(token), userId]);
  const h = await headers();
  (await cookies()).set('sid', token, { httpOnly: true, sameSite: 'lax', secure: h.get('x-forwarded-proto') === 'https', path: '/', maxAge: 2592000 });
}
export async function endSession() {
  const jar = await cookies();
  const t = jar.get('sid')?.value;
  if (t) await q('delete from sessions where token_hash=$1', [sha(t)]);
  jar.delete('sid');
}
export const currentUser = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get('sid')?.value;
  if (!t) return null;
  return (await one<User>(`select u.id,u.name,u.email,u.phone,u.role,u.address,u.city,u.state,u.pincode from sessions s join users u on u.id=s.user_id
    where s.token_hash=$1 and s.expires_at>now() and not u.blocked`, [sha(t)])) ?? null;
});
export async function requireUser() { return (await currentUser()) ?? redirect('/login'); }
export async function requireAdmin() {
  const u = await currentUser();
  if (u?.role !== 'admin') redirect('/login?next=/admin');
  return u;
}
/** Returns true when this key has been used too often recently. */
export async function limited(key: string, max: number, minutes: number) {
  const r = await one<{ n: number }>(`select count(*)::int n from attempts where key=$1 and at>now()-make_interval(mins=>$2)`, [key, minutes]);
  if (r!.n >= max) return true;
  await q('insert into attempts(key) values($1)', [key]);
  return false;
}
export async function clientIp() { return (await headers()).get('x-forwarded-for')?.split(',')[0] ?? 'local'; }
