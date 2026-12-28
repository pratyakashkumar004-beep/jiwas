import { q } from '@/lib/db';
import { inr, label } from '@/lib/format';
import { Totals } from './Totals';
export async function OrderView({ o }: { o: any }) {
  const [items, events] = await Promise.all([q('select * from order_items where order_id=$1 order by id', [o.id]), q('select * from order_events where order_id=$1 order by id', [o.id])]);
  return <div className="grid gap-4">
    <div className="card"><p className="text-sm text-mauve">Order</p><p className="font-serif text-2xl">JW{o.id}</p>
      <p>Status: <b>{label(o.status)}</b></p><p className="text-sm">{o.payment_method === 'cod' ? 'Cash on Delivery' : 'Online payment'} · {label(o.payment_status)}</p></div>
    <ol className="card">{events.map((e) => <li key={e.id} className="border-l-2 border-gold py-1 pl-3 text-sm">{label(e.status)} · {e.at.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}</li>)}</ol>
    <div className="card"><ul className="mb-3">{items.map((i) => <li key={i.id} className="flex justify-between gap-3 py-1 text-sm"><span>{i.qty} × {i.name} ({i.size})</span><span>{inr(i.unit * i.qty)}</span></li>)}</ul>
      <Totals subtotal={o.subtotal} discount={o.discount} shipping={o.shipping} total={o.total} /></div>
    <div className="card text-sm"><b>Delivering to</b><br />{o.name} · {o.phone}<br />{o.address}, {o.city}, {o.state} {o.pincode}</div>
  </div>;
}
