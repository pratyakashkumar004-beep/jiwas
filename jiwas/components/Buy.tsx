'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCart } from './cart';

export function Buy({ id, sizes, stock, priced, whatsapp }: { id: number; sizes: string[]; stock: number | null; priced: boolean; whatsapp: string | null }) {
  const { add, lines, ready } = useCart();
  const router = useRouter();
  const [size, setSize] = useState(sizes[0] ?? '');
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState('');
  if (!priced || !stock) {
    return <div className="card mt-5">
      <p>{stock === 0 ? 'This piece is sold out.' : 'This piece is not yet open for online ordering.'}</p>
      {whatsapp ? <a className="btn mt-3" href={whatsapp} target="_blank" rel="noopener">Enquire on WhatsApp</a> : <Link className="btn mt-3" href="/contact">Enquire</Link>}
    </div>;
  }
  const inBag = lines.filter((l) => l.id === id).reduce((n, l) => n + l.qty, 0);
  const max = Math.min(stock, 20);
  function put() {
    if (inBag + qty > max) { setMsg(`Only ${stock} available; you have ${inBag} in your bag.`); return false; }
    add({ id, size, qty }); setMsg('Added to your bag.'); return true;
  }
  return (
    <div className="mt-5">
      <fieldset><legend className="lbl">Size</legend><div className="flex flex-wrap gap-2">{sizes.map((s) => <button key={s} type="button" aria-pressed={s === size} onClick={() => setSize(s)} className={s === size ? 'btn' : 'btn-line'}>{s}</button>)}</div></fieldset>
      <div className="mt-4 flex items-center gap-3"><span className="lbl !mb-0">Quantity</span>
        <button className="btn-line w-12 px-0" aria-label="Decrease" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><output>{qty}</output>
        <button className="btn-line w-12 px-0" aria-label="Increase" onClick={() => setQty(Math.min(max, qty + 1))}>+</button>
        {stock <= 5 && <span className="text-sm text-burgundy">Only {stock} left</span>}</div>
      <div className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-2 gap-3 border-t border-blush bg-ivory p-3 md:static md:mt-5 md:border-0 md:p-0">
        <button className="btn-line" disabled={!ready} onClick={put}>Add to Cart</button>
        <button className="btn" disabled={!ready} onClick={() => { if (inBag || put()) router.push('/checkout'); }}>Buy Now</button>
      </div>
      {msg && <p className="mt-2 text-sm" role="status">{msg} <Link className="underline" href="/cart">View bag</Link></p>}
    </div>
  );
}
