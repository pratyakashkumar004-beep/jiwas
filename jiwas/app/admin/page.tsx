import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { inr } from '@/lib/format';
export default async function Page() {
  await requireAdmin();
  const s = await one(`select count(*)::int orders, coalesce(sum(total),0)::bigint::text value, coalesce(sum(total) filter(where payment_status='paid'),0)::bigint::text paid from orders where status not in('cancelled','awaiting_payment')`);
  const c = await one(`select (select count(*) from users where role='customer')::int customers, (select count(*) from products where price is null or stock is null)::int unset,
    (select count(*) from products where stock<=2)::int low, (select count(*) from messages where not handled)::int msgs`);
  const top = await q(`select t.name, sum(t.qty)::int n, sum(t.qty*t.unit)::int v from order_items t join orders o on o.id=t.order_id where o.status not in('cancelled','awaiting_payment') group by 1 order by 2 desc limit 5`);
  const days = await q(`select to_char(d,'DD Mon') as day, count(o.id)::int n, coalesce(sum(o.total),0)::int v from generate_series((now() at time zone 'Asia/Kolkata')::date-6, (now() at time zone 'Asia/Kolkata')::date, '1 day') d
    left join orders o on (o.created_at at time zone 'Asia/Kolkata')::date=d::date and o.status not in('cancelled','awaiting_payment') group by d order by d`);
  return <>
    <h1 className="mb-4 !text-3xl">Overview</h1>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[['Orders', s.orders], ['Order value', inr(Number(s.value))], ['Paid', inr(Number(s.paid))], ['Customers', c.customers], ['Low stock (≤2)', c.low], ['Unread messages', c.msgs]].map(([k, v]) =>
      <div key={k} className="card"><p className="text-sm text-mauve">{k}</p><p className="font-serif text-2xl">{v}</p></div>)}</div>
    {c.unset > 0 && <p className="card mt-4 border-gold">{c.unset} products have no price or stock yet. <Link className="underline" href="/admin/pricing">Set them now</Link></p>}
    <h2 className="mb-2 mt-8 !text-2xl">Last 7 days</h2><table className="tbl card"><thead><tr><th>Day</th><th>Orders</th><th>Value</th></tr></thead><tbody>{days.map((d) => <tr key={d.day}><td>{d.day}</td><td>{d.n}</td><td>{inr(d.v)}</td></tr>)}</tbody></table>
    <h2 className="mb-2 mt-8 !text-2xl">Top products</h2>{top.length ? <table className="tbl card"><tbody>{top.map((t) => <tr key={t.name}><td>{t.name}</td><td>{t.n} sold</td><td>{inr(t.v)}</td></tr>)}</tbody></table> : <p className="card">No sales yet.</p>}
  </>;
}
