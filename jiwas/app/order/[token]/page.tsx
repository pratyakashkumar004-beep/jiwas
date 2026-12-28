import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { one } from '@/lib/db';
import { OrderView } from '@/components/OrderView';
export const metadata: Metadata = { title: 'Your order', robots: { index: false }, referrer: 'no-referrer' };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const o = await one('select * from orders where token=$1', [(await params).token]);
  if (!o) notFound();
  const head = o.status === 'awaiting_payment' ? 'Payment pending' : o.status === 'cancelled' ? 'Order cancelled' : 'Thank you for your order';
  return <div className="wrap max-w-2xl py-8"><h1 className="mb-4 text-center !text-3xl">{head}</h1><OrderView o={o} /></div>;
}
