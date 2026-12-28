'use client';
import { useEffect, useState } from 'react';
import { useCart } from './cart';
export type Info = { id: number; slug: string; name: string; image: string | null; price: number | null; final: number | null; stock: number | null; sizes: string[] };
type Data = { products: Info[]; shippingFee: number | null; freeAbove: number; cod: boolean };
export function useBag() {
  const cart = useCart();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const ids = [...new Set(cart.lines.map((l) => l.id))].sort().join(',');
  useEffect(() => {
    if (!cart.ready) return;
    setFailed(false);
    fetch(`/api/cart?ids=${ids}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject())).then(setData).catch(() => setFailed(true));
  }, [ids, cart.ready]);
  const rows = cart.lines.map((l) => {
    const p = data?.products.find((x) => x.id === l.id);
    const taken = cart.lines.filter((x) => x.id === l.id).reduce((n, x) => n + x.qty, 0);
    const problem = !data ? '' : !p || p.final == null ? 'No longer available' : !p.stock ? 'Sold out' : taken > p.stock ? `Only ${p.stock} left` : !p.sizes.includes(l.size) ? 'Size unavailable' : '';
    return { ...l, p, problem };
  });
  const good = rows.filter((r) => r.p?.final != null);
  const subtotal = good.reduce((n, r) => n + r.p!.price! * r.qty, 0);
  const payable = good.reduce((n, r) => n + r.p!.final! * r.qty, 0);
  const shipping = data?.shippingFee == null ? null : data.freeAbove && payable >= data.freeAbove ? 0 : data.shippingFee;
  return { cart, data, failed, rows, subtotal, discount: subtotal - payable, shipping, total: payable + (shipping ?? 0), blocked: rows.some((r) => r.problem), loading: !cart.ready || (!data && !failed) };
}
