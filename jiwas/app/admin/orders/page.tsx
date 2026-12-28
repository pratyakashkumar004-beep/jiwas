import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { releaseStale } from '@/lib/orders';
import { q } from '@/lib/db';
import { inr, label } from '@/lib/format';
export default async function Page() {
  await requireAdmin();
  await releaseStale();
  const rows = await q('select id,name,phone,total,status,payment_method,payment_status,note,created_at from orders order by id desc limit 300');
  return <><h1 className="mb-4 !text-3xl">Orders</h1>{rows.length ? <ul className="grid gap-2">{rows.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="card block">
    <b>JW{o.id}</b> · {o.name} · {inr(o.total)}<br /><span className="text-sm text-mauve">{label(o.status)} · {o.payment_method.toUpperCase()} {o.payment_status} · {o.created_at.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</span>{o.note && <p className="text-sm text-red-700">{o.note}</p>}</Link></li>)}</ul> : <p className="card">No orders yet.</p>}</>;
}
