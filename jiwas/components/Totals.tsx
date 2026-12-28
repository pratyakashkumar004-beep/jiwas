import { inr } from '@/lib/format';
export function Totals({ subtotal, discount, shipping, total }: { subtotal: number; discount: number; shipping: number | null; total: number }) {
  return <dl className="grid grid-cols-2 gap-y-2 [&_dd]:text-right">
    <dt>Subtotal</dt><dd>{inr(subtotal)}</dd>
    <dt>Discount</dt><dd className="text-green-800">−{inr(discount)}</dd>
    <dt>Delivery</dt><dd>{shipping == null ? 'To be confirmed' : shipping === 0 ? 'Free' : inr(shipping)}</dd>
    <dt className="border-t border-blush pt-2 font-serif text-xl">Total</dt><dd className="border-t border-blush pt-2 font-serif text-xl">{inr(total)}</dd>
  </dl>;
}
