'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { placeOrder, verifyPayment } from '@/app/actions';
import { useBag } from './useBag';
import { Totals } from './Totals';
import { AddressFields } from './AddressFields';
import type { User } from '@/lib/auth';

const loadRazorpay = () => new Promise<boolean>((ok) => {
  if ((window as any).Razorpay) return ok(true);
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = () => ok(true); s.onerror = () => ok(false);
  document.body.appendChild(s);
});

export function Checkout({ user, online }: { user: User | null; online: boolean }) {
  const b = useBag();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  if (done) return <p className="wrap py-24 text-center" role="status">Opening your order…</p>;
  if (b.loading) return <p className="wrap py-24 text-center" role="status">Loading…</p>;
  if (!b.rows.length) return <div className="wrap py-24 text-center"><h1>Your bag is empty</h1><Link className="btn mt-4" href="/shop">Start shopping</Link></div>;
  const methods = [...(b.data?.cod ? [['cod', 'Cash on Delivery']] : []), ...(online ? [['online', 'Pay online (UPI, card, net banking)']] : [])];

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const form = Object.fromEntries(new FormData(e.currentTarget));
      if (form.method === 'online' && !(await loadRazorpay())) throw new Error('Payment window could not load.');
      const r = await placeOrder({ customer: form, lines: b.cart.lines, method: form.method });
      if ('error' in r) { setError(r.error!); setBusy(false); return; }
      const finish = () => { setDone(true); b.cart.clear(); router.push(`/order/${r.token}`); };
      if (!r.rzp) return finish();
      new (window as any).Razorpay({
        key: r.rzp.key, order_id: r.rzp.orderId, name: "JIWA'S", image: '/brand/logo.png', theme: { color: '#7a1f3d' },
        prefill: { name: form.name, email: form.email, contact: form.phone },
        handler: async (p: any) => {
          if (await verifyPayment(p.razorpay_order_id, p.razorpay_payment_id, p.razorpay_signature)) finish();
          else { setError('We could not verify the payment. Please contact us before paying again.'); setBusy(false); }
        },
        modal: { ondismiss: () => { setError('Payment was not completed. Your bag is saved.'); setBusy(false); } },
      }).open();
    } catch {
      setError('Something went wrong. Please check your connection and try again.'); setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="wrap grid gap-6 py-8 md:grid-cols-[1fr_340px]">
      <div><h1 className="mb-4">Checkout</h1>
        {!user && <p className="mb-4 text-sm">Have an account? <Link className="underline" href="/login?next=/checkout">Sign in</Link>, or continue as a guest.</p>}
        <AddressFields v={user ?? {}} />
        <fieldset className="mt-5"><legend className="font-serif text-2xl">Payment</legend>
          {methods.length === 0 && <p className="err">No payment method is available right now.</p>}
          {methods.map(([v, t], i) => <label key={v} className="card mt-2 flex items-center gap-3"><input type="radio" name="method" value={v} defaultChecked={i === 0} className="size-5" />{t}</label>)}</fieldset>
      </div>
      <aside className="card h-fit"><h2 className="!text-2xl">Order summary</h2>
        <ul className="my-3 text-sm">{b.rows.map((r) => <li key={r.id + r.size} className="py-1">{r.qty} × {r.p?.name ?? 'Unavailable'} ({r.size}){r.problem && <span className="text-red-700"> — {r.problem}</span>}</li>)}</ul>
        <Totals {...b} />
        {error && <p className="err mt-3" role="alert">{error}</p>}
        {b.blocked ? <Link className="btn-line mt-4 w-full" href="/cart">Fix your bag</Link> : <button className="btn mt-4 w-full" disabled={busy || !methods.length}>{busy ? 'Placing order…' : 'Place order'}</button>}
      </aside>
    </form>
  );
}
