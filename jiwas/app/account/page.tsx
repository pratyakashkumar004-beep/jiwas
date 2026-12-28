import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { inr, label } from '@/lib/format';
import { ActionForm } from '@/components/ActionForm';
import { AddressFields } from '@/components/AddressFields';
import { saveProfile, changePassword, logout } from '../actions';
export const metadata = { title: 'My account', robots: { index: false } };
export default async function Page() {
  const u = await requireUser();
  const orders = await q('select id,token,total,status,created_at from orders where user_id=$1 order by id desc', [u.id]);
  return <div className="wrap grid gap-8 py-8 md:grid-cols-2">
    <section><h1 className="!text-3xl">Hello, {u.name}</h1><p className="text-mauve">{u.email}</p>
      <h2 className="mb-3 mt-6 !text-2xl">Order history</h2>
      {orders.length ? <ul className="grid gap-2">{orders.map((o) => <li key={o.id}><Link className="card flex justify-between" href={`/order/${o.token}`}><span>JW{o.id} · {label(o.status)}</span><span>{inr(o.total)}</span></Link></li>)}</ul>
        : <p className="card">No orders yet. <Link className="underline" href="/shop">Start shopping</Link></p>}
      <form action={logout} className="mt-6"><button className="btn-line">Log out</button></form></section>
    <section><h2 className="mb-3 !text-2xl">Profile</h2><ActionForm action={saveProfile} submit="Save profile"><AddressFields v={u} email={false} /></ActionForm>
      <h2 className="mb-3 mt-8 !text-2xl">Change password</h2><ActionForm action={changePassword} submit="Update password">
        <input name="current" type="password" required placeholder="Current password" aria-label="Current password" className="field" autoComplete="current-password" />
        <input name="password" type="password" required minLength={8} placeholder="New password" aria-label="New password" className="field" autoComplete="new-password" /></ActionForm></section>
  </div>;
}
