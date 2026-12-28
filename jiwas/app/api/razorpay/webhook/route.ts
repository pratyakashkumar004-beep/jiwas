import { validSignature, markPaid } from '@/lib/orders';
export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const body = await req.text();
  if (!secret || !validSignature(body, req.headers.get('x-razorpay-signature') ?? '', secret)) return new Response('invalid', { status: 401 });
  const e = JSON.parse(body);
  const pay = e.payload?.payment?.entity;
  if ((e.event === 'payment.captured' || e.event === 'order.paid') && pay?.order_id) await markPaid(pay.order_id, pay.id);
  return new Response('ok');
}
