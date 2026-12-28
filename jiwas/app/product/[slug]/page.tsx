import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProduct, listProducts, settings, SITE } from '@/lib/catalog';
import { q } from '@/lib/db';
import { Grid, Price } from '@/components/ProductCard';
import { Gallery } from '@/components/Gallery';
import { Buy } from '@/components/Buy';

type Props = { params: Promise<{ slug: string }> };
const desc = (p: { name: string; description: string }) => p.description || `${p.name} from JIWA'S.`;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  return { title: p.name, description: desc(p), alternates: { canonical: `/product/${p.slug}` }, openGraph: { title: p.name, description: desc(p), images: p.image ? [p.image] : undefined } };
}
export default async function Page({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const [images, siblings, s, all] = await Promise.all([
    q<{ url: string; alt: string }>('select url,alt from product_images where product_id=$1 order by sort,id', [p.id]),
    p.group_key ? q<{ slug: string; color: string; name: string }>('select slug,color,name from products where group_key=$1 and active order by id', [p.group_key]) : Promise.resolve([]),
    settings(), listProducts()]);
  const related = all.filter((x) => x.id !== p.id).sort((a, b) => Number(b.group_key === p.group_key && !!p.group_key) - Number(a.group_key === p.group_key && !!p.group_key) || Number(b.color === p.color) - Number(a.color === p.color)).slice(0, 4);
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: desc(p), color: p.color || undefined, image: images.map((i) => SITE + i.url), brand: { '@type': 'Brand', name: "JIWA'S" },
    offers: p.final == null ? undefined : { '@type': 'Offer', priceCurrency: 'INR', price: (p.final / 100).toFixed(2), url: `${SITE}/product/${p.slug}`, availability: `https://schema.org/${p.stock ? 'InStock' : 'OutOfStock'}` } };
  const wa = s.whatsapp && `https://wa.me/${s.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello JIWA'S, I am interested in ${p.name} (${SITE}/product/${p.slug})`)}`;
  return (
    <div className="wrap py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Gallery images={images} />
        <div>
          <h1 className="!text-3xl">{p.name}</h1>
          <p className="mt-2 text-2xl"><Price p={p} /></p>
          {p.description && <p className="mt-4">{p.description}</p>}
          {siblings.length > 1 && <div className="mt-4"><p className="lbl">Colour: {p.color}</p><div className="flex flex-wrap gap-2">{siblings.map((x) => (
            <Link key={x.slug} href={`/product/${x.slug}`} aria-current={x.slug === p.slug ? 'true' : undefined} title={x.name} className={x.slug === p.slug ? 'btn px-4' : 'btn-line px-4'}>{x.name.split(' - ')[1] ?? x.color}</Link>))}</div></div>}
          <Buy id={p.id} sizes={p.sizes} stock={p.stock} priced={p.final != null} whatsapp={wa || null} />
          <details className="card mt-6" open><summary className="cursor-pointer font-serif text-xl">Specifications</summary>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">{Object.entries({ ...(p.color && { Colour: p.color }), Size: p.sizes.join(', '), ...p.specs }).map(([k, v]) => <div key={k} className="contents"><dt className="text-mauve">{k}</dt><dd>{v}</dd></div>)}</dl></details>
          <details className="card mt-3"><summary className="cursor-pointer font-serif text-xl">Delivery</summary>
            <p className="mt-3 whitespace-pre-line text-sm">{s.delivery_info || 'Delivery time and charges are confirmed by our team after you order.'}</p></details>
        </div>
      </div>
      <section className="mt-14"><h2 className="mb-5 text-center">You may also like</h2><Grid items={related} /></section>
    </div>
  );
}
