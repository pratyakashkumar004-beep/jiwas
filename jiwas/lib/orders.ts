import 'server-only';
import { randomBytes, createHmac, timingSafeEqual } from 'node:crypto';
import type pg from 'pg';
import { tx } from './db';
import { SELECT, settings, type Product } from './catalog';

export type Line = { id: number; size: string; qty: number };
export type Customer = { name: string; phone: string; email: string; address: string; city: string; state: string; pincode: string };
export class OrderError extends Error {}
export const razorpayReady = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET);

export async function restock(c: pg.PoolClient, orderId: number) {
  const r = await c.query('update orders set restocked=true where id=$1 and not restocked returning id', [orderId]);
  if (r.rowCount) await c.query(`update products p set stock=p.stock+t.qty from (select product_id,sum(qty) qty from order_items where order_id=$1 group by 1) t where p.id=t.product_id and p.stock is not null`, [orderId]);
}
/** Unpaid online orders hold stock for 30 minutes only. */
export async function releaseStale() {
  await tx(async (c) => {
    const r = await c.query(`update orders set status='cancelled' where status='awaiting_payment' and created_at<now()-interval '30 minutes' returning id`);
    for (const o of r.rows) await restock(c, o.id);
  });
}

export async function createOrder(userId: number | null, cust: Customer, lines: Line[], method: 'cod' | 'online') {
  await releaseStale();
  const s = await settings();
  if (method === 'online' && !razorpayReady()) throw new OrderError('Online payment is not available yet.');
  if (method === 'cod' && s.cod_enabled === 'no') throw new OrderError('Cash on Delivery is not available.');
  return tx(async (c) => {
    const ids = [...new Set(lines.map((l) => l.id))].sort((a, b) => a - b);
    // Lock rows in id order so two buyers cannot take the last piece.
    await c.query('select id from products where id=any($1) order by id for update', [ids]);
    const found: Product[] = (await c.query(`select * from (${SELECT}) s where id=any($1) and active`, [ids])).rows;
    const left = new Map(found.map((p) => [p.id, p.stock ?? 0]));
    let subtotal = 0, payable = 0;
    const items = lines.map((l) => {
      const p = found.find((x) => x.id === l.id);
      if (!p || p.final == null || p.price == null) throw new OrderError('An item in your bag is no longer available for purchase.');
      if (!p.sizes.includes(l.size)) throw new OrderError(`${p.name}: that size is not available.`);
      const remaining = left.get(p.id)! - l.qty;
      if (remaining < 0) throw new OrderError(`${p.name}: only ${p.stock ?? 0} in stock.`);
      left.set(p.id, remaining);
      subtotal += p.price * l.qty; payable += p.final * l.qty;
      return { p, l };
    });
    const free = Number(s.free_shipping_above || 0) * 100;
    const shipping = s.shipping_fee ? (free && payable >= free ? 0 : Math.round(Number(s.shipping_fee) * 100)) : null;
    const token = randomBytes(18).toString('hex');
    const status = method === 'cod' ? 'placed' : 'awaiting_payment';
    const order = (await c.query(
      `insert into orders(token,user_id,name,phone,email,address,city,state,pincode,subtotal,discount,shipping,total,payment_method,status)
       values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id,token,total`,
      [token, userId, cust.name, cust.phone, cust.email, cust.address, cust.city, cust.state, cust.pincode, subtotal, subtotal - payable, shipping, payable + (shipping ?? 0), method, status])).rows[0];
    for (const { p, l } of items) {
      await c.query('insert into order_items(order_id,product_id,name,size,qty,mrp,unit) values($1,$2,$3,$4,$5,$6,$7)', [order.id, p.id, p.name, l.size, l.qty, p.price, p.final]);
      await c.query('update products set stock=stock-$1 where id=$2', [l.qty, p.id]);
    }
    await c.query('insert into order_events(order_id,status) values($1,$2)', [order.id, status]);
    if (method === 'online') {
      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST', signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64') },
        body: JSON.stringify({ amount: order.total, currency: 'INR', receipt: `JW${order.id}` }),
      }).catch(() => null);
      if (!res?.ok) throw new OrderError('Could not reach the payment provider. You have not been charged.');
      await c.query('update orders set rzp_order_id=$1 where id=$2', [(await res.json()).id, order.id]);
    }
    return order as { id: number; token: string; total: number };
  });
}

export function validSignature(payload: string, signature: string, secret: string) {
  const a = Buffer.from(createHmac('sha256', secret).update(payload).digest('hex'));
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
/** Call only after a signature has been verified. */
export async function markPaid(rzpOrderId: string, paymentId: string) {
  await tx(async (c) => {
    const o = (await c.query('select * from orders where rzp_order_id=$1 for update', [rzpOrderId])).rows[0];
    if (!o || o.payment_status === 'paid') return;
    const late = o.status === 'cancelled';
    await c.query(`update orders set payment_status='paid', rzp_payment_id=$2, status=case when status='awaiting_payment' then 'placed' else status end,
      note=case when $3 then 'Paid after cancellation: check stock or refund.' else note end where id=$1`, [o.id, paymentId, late]);
    if (!late) await c.query(`insert into order_events(order_id,status) values($1,'placed')`, [o.id]);
  });
}
