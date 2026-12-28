import type { Metadata } from 'next';
import Link from 'next/link';
import { listProducts, categories, type Filters } from '@/lib/catalog';
import { q } from '@/lib/db';
import { Grid } from '@/components/ProductCard';

export const metadata: Metadata = { title: 'Shop the collection', description: "Browse JIWA'S suit sets and ethnic wear by category, colour and price.", alternates: { canonical: '/shop' } };

export default async function Shop({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const f = Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === 'string')) as Filters;
  const [items, cats, colors] = await Promise.all([listProducts(f), categories(), q<{ color: string }>(`select distinct color from products where active and color<>'' order by 1`)]);
  const title = cats.find((c) => c.slug === f.category)?.name ?? ({ 'new-arrivals': 'New arrivals', 'best-sellers': 'Best sellers' } as Record<string, string>)[f.category ?? ''] ?? 'The collection';
  const active = Object.values(f).some(Boolean);
  return (
    <div className="wrap py-8">
      <h1 className="text-center">{title}</h1><div className="rule" />
      <form id="search" action="/shop" className="card mb-6 mt-4">
        <label className="lbl" htmlFor="q">Search</label><input id="q" name="q" defaultValue={f.q} className="field" placeholder="Name or colour" />
        <details className="mt-3" open={active && !f.q}><summary className="min-h-11 cursor-pointer py-2">Filters and sorting</summary>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <label><span className="lbl">Category</span><select name="category" defaultValue={f.category ?? ''} className="field"><option value="">All</option><option value="new-arrivals">New arrivals</option><option value="best-sellers">Best sellers</option>{cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select></label>
            <label><span className="lbl">Colour</span><select name="color" defaultValue={f.color ?? ''} className="field"><option value="">All</option>{colors.map((c) => <option key={c.color}>{c.color}</option>)}</select></label>
            <label><span className="lbl">Min ₹</span><input name="min" type="number" min="0" defaultValue={f.min} className="field" /></label>
            <label><span className="lbl">Max ₹</span><input name="max" type="number" min="0" defaultValue={f.max} className="field" /></label>
            <label><span className="lbl">Sort by</span><select name="sort" defaultValue={f.sort ?? ''} className="field"><option value="">Newest</option><option value="popular">Popularity</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>
            <label className="flex items-center gap-2"><input type="checkbox" name="available" value="1" defaultChecked={!!f.available} className="size-5" />In stock only</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="new" value="1" defaultChecked={!!f.new} className="size-5" />New only</label>
          </div>
        </details>
        <div className="mt-3 flex gap-3"><button className="btn">Apply</button>{active && <Link className="btn-line" href="/shop">Clear</Link>}</div>
      </form>
      <p className="mb-3 text-sm text-mauve" role="status">{items.length} {items.length === 1 ? 'piece' : 'pieces'}</p>
      {items.length ? <Grid items={items} /> : <div className="py-16 text-center"><h2>Nothing here yet</h2><p className="my-3 text-mauve">Try other filters, or see everything.</p><Link className="btn" href="/shop">View all</Link></div>}
    </div>
  );
}
