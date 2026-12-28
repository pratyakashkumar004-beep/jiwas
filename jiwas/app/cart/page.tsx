'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useBag } from '@/components/useBag';
import { Totals } from '@/components/Totals';
import { inr } from '@/lib/format';

export default function Cart() {
  const b = useBag();
  if (b.loading) return <p className="wrap py-24 text-center" role="status">Loading your bag…</p>;
  if (!b.rows.length) return <div className="wrap py-24 text-center"><h1>Your bag is empty</h1><p className="my-4 text-mauve">Something beautiful is waiting.</p><Link className="btn" href="/shop">Start shopping</Link></div>;
  if (b.failed) return <p className="wrap py-24 text-center err">Could not load your bag. Check your connection and refresh.</p>;
  return (
    <div className="wrap grid gap-6 py-8 md:grid-cols-[1fr_340px]">
      <div><h1 className="mb-4">Your bag</h1>
        <ul className="grid gap-3">{b.rows.map((r) => (
          <li key={r.id + r.size} className="card flex gap-3">
            {r.p?.image && <Image src={r.p.image} alt="" width={80} height={100} className="rounded-lg object-cover" />}
            <div className="flex-1">
              <p className="font-serif text-lg">{r.p ? <Link href={`/product/${r.p.slug}`}>{r.p.name}</Link> : 'Unavailable item'}</p>
              <p className="text-sm text-mauve">{r.size}{r.p?.final != null && ` · ${inr(r.p.final)}`}</p>
              {r.problem && <p className="text-sm text-red-700">{r.problem}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button className="btn-line w-12 px-0" aria-label="Decrease quantity" onClick={() => b.cart.set(r.id, r.size, r.qty - 1)}>−</button><output>{r.qty}</output>
                <button className="btn-line w-12 px-0" aria-label="Increase quantity" disabled={!r.p?.stock || r.qty >= r.p.stock} onClick={() => b.cart.set(r.id, r.size, r.qty + 1)}>+</button>
                <button className="min-h-11 text-sm underline" onClick={() => b.cart.set(r.id, r.size, 0)}>Remove</button></div>
            </div></li>))}</ul></div>
      <aside className="card h-fit"><h2 className="mb-3 !text-2xl">Summary</h2><Totals {...b} />
        {b.blocked ? <p className="err mt-4">Please fix the items marked above.</p> : <Link className="btn mt-4 w-full" href="/checkout">Checkout</Link>}</aside>
    </div>
  );
}
