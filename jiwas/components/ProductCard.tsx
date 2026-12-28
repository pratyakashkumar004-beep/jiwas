import Image from 'next/image';
import Link from 'next/link';
import type { Product } from '@/lib/catalog';
import { inr } from '@/lib/format';

export function Price({ p }: { p: Product }) {
  if (p.final == null) return <span className="text-mauve">Price on request</span>;
  return <span><b className="text-burgundy">{inr(p.final)}</b>{p.final < p.price! && <> <s className="text-mauve">{inr(p.price!)}</s> <span className="text-xs text-gold">{Math.round(100 - (p.final * 100) / p.price!)}% off</span></>}</span>;
}
export function ProductCard({ p }: { p: Product }) {
  return (
    <Link href={`/product/${p.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-blush bg-blush-soft">
        {p.image && <Image src={p.image} alt={p.name} fill sizes="(max-width:768px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-105" />}
        {p.hover && <Image src={p.hover} alt="" fill sizes="25vw" className="object-cover opacity-0 transition duration-500 group-hover:opacity-100 max-md:hidden" />}
        {p.stock === 0 && <span className="absolute left-2 top-2 rounded-full bg-plum px-3 py-1 text-xs text-ivory">Sold out</span>}
      </div>
      <h3 className="mt-2 !text-lg">{p.name}</h3>
      <p className="text-sm"><Price p={p} /></p>
    </Link>
  );
}
export const Grid = ({ items }: { items: Product[] }) => <div className="grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-4 md:gap-x-5">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
