'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { q, one } from '@/lib/db';
import { startSession, endSession, limited, clientIp, requireUser, currentUser } from '@/lib/auth';
import { hashPassword, checkPassword } from '@/lib/password';
import { createOrder, OrderError, validSignature, markPaid } from '@/lib/orders';
import { address, email, phone, first } from '@/lib/validate';
import type { State } from '@/components/ActionForm';

const safeNext = (n: unknown) => (typeof n === 'string' && /^\/(?![/\\])[\w\-/?=&]*$/.test(n) ? n : '/account');
const data = (f: FormData) => Object.fromEntries(f);
const password = z.string().min(8, 'Password needs at least 8 characters.').max(100);

export async function register(_: State, f: FormData): Promise<State> {
  const r = z.object({ name: z.string().trim().min(2, 'Enter your name.').max(80), email, phone, password }).safeParse(data(f));
  if (!r.success) return { error: first(r.error) };
  if (await limited(`reg:${await clientIp()}`, 10, 60)) return { error: 'Too many attempts. Try again later.' };
  const u = await one(`insert into users(name,email,phone,password_hash) values($1,$2,$3,$4) on conflict(email) do nothing returning id`, [r.data.name, r.data.email, r.data.phone, hashPassword(r.data.password)]);
  if (!u) return { error: 'That email is already registered. Please sign in.' };
  await startSession(u.id);
  redirect(safeNext(f.get('next')));
}
export async function login(_: State, f: FormData): Promise<State> {
  const mail = String(f.get('email') ?? '').trim().toLowerCase();
  if (await limited(`login:${mail}:${await clientIp()}`, 8, 15)) return { error: 'Too many attempts. Wait 15 minutes.' };
  const u = await one('select id,password_hash,blocked,role from users where email=$1', [mail]);
  if (!u || u.blocked || !checkPassword(String(f.get('password') ?? ''), u.password_hash)) return { error: 'Email or password is incorrect.' };
  await startSession(u.id);
  redirect(f.get('next') ? safeNext(f.get('next')) : u.role === 'admin' ? '/admin' : '/account');
}
export async function logout() { await endSession(); redirect('/'); }

export async function saveProfile(_: State, f: FormData): Promise<State> {
  const u = await requireUser();
  const r = address.omit({ email: true }).safeParse(data(f));
  if (!r.success) return { error: first(r.error) };
  const d = r.data;
  await q('update users set name=$2,phone=$3,address=$4,city=$5,state=$6,pincode=$7 where id=$1', [u.id, d.name, d.phone, d.address, d.city, d.state, d.pincode]);
  revalidatePath('/account');
  return { ok: 'Profile saved.' };
}
export async function changePassword(_: State, f: FormData): Promise<State> {
  const u = await requireUser();
  const r = password.safeParse(f.get('password'));
  if (!r.success) return { error: first(r.error) };
  if (await limited(`pw:${u.id}`, 8, 15)) return { error: 'Too many attempts.' };
  const row = await one('select password_hash from users where id=$1', [u.id]);
  if (!checkPassword(String(f.get('current') ?? ''), row.password_hash)) return { error: 'Current password is incorrect.' };
  await q('update users set password_hash=$2 where id=$1', [u.id, hashPassword(r.data)]);
  await q('delete from sessions where user_id=$1', [u.id]);
  await startSession(u.id);
  return { ok: 'Password changed.' };
}

const lines = z.array(z.object({ id: z.number().int().positive(), size: z.string().max(40), qty: z.number().int().min(1).max(20) })).min(1, 'Your bag is empty.').max(40);
export async function placeOrder(input: { customer: unknown; lines: unknown; method: unknown }) {
  const c = address.safeParse(input.customer), l = lines.safeParse(input.lines), m = z.enum(['cod', 'online']).safeParse(input.method);
  if (!c.success) return { error: first(c.error) };
  if (!l.success) return { error: first(l.error) };
  if (!m.success) return { error: 'Choose a payment method.' };
  if (await limited(`order:${await clientIp()}`, 15, 60)) return { error: 'Too many orders from this connection. Please try later.' };
  try {
    const user = await currentUser();
    const o = await createOrder(user?.id ?? null, c.data, l.data, m.data);
    const row = await one('select rzp_order_id from orders where id=$1', [o.id]);
    return { token: o.token, total: o.total, rzp: m.data === 'online' ? { key: process.env.RAZORPAY_KEY_ID!, orderId: row.rzp_order_id as string } : null };
  } catch (e) {
    if (e instanceof OrderError) return { error: e.message };
    console.error(e);
    return { error: 'We could not place your order. Please try again.' };
  }
}
export async function verifyPayment(orderId: string, paymentId: string, signature: string) {
  if (!process.env.RAZORPAY_KEY_SECRET || !validSignature(`${orderId}|${paymentId}`, String(signature), process.env.RAZORPAY_KEY_SECRET)) return false;
  await markPaid(orderId, paymentId);
  return true;
}

export async function subscribe(_: State, f: FormData): Promise<State> {
  const r = email.safeParse(f.get('email'));
  if (!r.success) return { error: first(r.error) };
  if (await limited(`sub:${await clientIp()}`, 10, 60)) return { error: 'Please try later.' };
  await q('insert into subscribers(email) values($1) on conflict do nothing', [r.data]);
  return { ok: 'You are on the list.' };
}
export async function contact(_: State, f: FormData): Promise<State> {
  const r = z.object({ name: z.string().trim().min(2, 'Enter your name.').max(80), email, phone: z.string().trim().max(20), body: z.string().trim().min(5, 'Write a short message.').max(2000) }).safeParse(data(f));
  if (!r.success) return { error: first(r.error) };
  if (await limited(`msg:${await clientIp()}`, 5, 60)) return { error: 'Please try later.' };
  await q('insert into messages(name,email,phone,body) values($1,$2,$3,$4)', [r.data.name, r.data.email, r.data.phone, r.data.body]);
  return { ok: 'Message received. We will get back to you.' };
}
