import Image from 'next/image';
import Link from 'next/link';
import { listProducts, categories, settings, type Product } from '@/lib/catalog';
import { q } from '@/lib/db';
import { Grid } from '@/components/ProductCard';

function Section({ title, sub, items, href }: { title: string; sub: string; items: Product[]; href: string }) {
  if (!items.length) return null;
  return <section className="wrap mt-16"><div className="mb-6 text-center"><h2>{title}</h2><div className="rule" /><p className="text-mauve">{sub}</p></div>
    <Grid items={items} /><p className="mt-6 text-center"><Link className="btn-line" href={href}>View all</Link></p></section>;
}
export default async function Home() {
  const [all, cats, s, quotes] = await Promise.all([listProducts(), categories(), settings(),
    q('select name,quote from testimonials where published order by created_at desc limit 6')]);
  const find = (part: string) => all.find((p) => p.slug.includes(part)) ?? all[0];
  const hero = [find('heritage-arch'), find('black-paisley'), find('royal-elephant')];
  const best = all.filter((p) => p.is_bestseller).slice(0, 4);
  const trending = all.filter((p) => p.sold > 0).sort((a, b) => b.sold - a.sold).slice(0, 4);
  const featured = all.filter((p) => p.is_featured).slice(0, 4);
  const banner = find('crimson-cosmos');
  return (
    <>
      <section className="bg-gradient-to-br from-blush-soft via-ivory to-blush">
        <div className="wrap grid items-center gap-8 py-10 md:grid-cols-2 md:py-16">
          <div className="fade text-center md:text-left">
            <Image src="/brand/logo.png" alt="JIWA'S" width={190} height={190} priority className="mx-auto md:mx-0" />
            <h1 className="mt-5 text-burgundy">Grace, woven for every occasion</h1>
            <p className="mx-auto mt-3 max-w-md text-mauve md:mx-0">Suit sets and ethnic wear chosen for colour, print and detail.</p>
            <div className="mt-6 flex justify-center gap-3 md:justify-start"><Link className="btn" href="/shop">Shop the collection</Link><Link className="btn-line" href="/shop?category=new-arrivals">New in</Link></div>
          </div>
          <div className="grid grid-cols-3 items-center gap-2">{hero.map((p, i) => p?.image && (
            <Link key={p.id} href={`/product/${p.slug}`} className={`relative aspect-[3/5] overflow-hidden rounded-t-full border-2 border-gold-light ${i === 1 ? '' : 'translate-y-5'}`}>
              <Image src={p.image} alt={p.name} fill priority sizes="33vw" className="object-cover" /></Link>))}</div>
        </div>
      </section>

      <section className="wrap mt-14"><h2 className="text-center">Shop by category</h2><div className="rule" />
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">{cats.map((c) => (
          <Link key={c.id} href={`/shop?category=${c.slug}`} className="card grid min-h-24 place-items-center text-center font-serif text-2xl transition hover:-translate-y-1 hover:border-gold">{c.name}</Link>))}</div></section>

      <Section title="New arrivals" sub="Fresh from the loom to your wardrobe" items={all.slice(0, 8)} href="/shop?category=new-arrivals" />

      {banner?.image && <section className="mt-16 bg-plum text-ivory"><div className="wrap grid items-center gap-6 py-10 md:grid-cols-2">
        <div className="relative aspect-[4/5] max-h-[520px]"><Image src={banner.image} alt={banner.name} fill sizes="(max-width:768px) 100vw, 50vw" className="object-contain" /></div>
        <div className="text-center"><p className="text-sm tracking-[.3em] text-gold-light">THE CAMPAIGN</p><h2 className="mt-2">{banner.name}</h2><div className="rule" />
          <p className="text-blush">{banner.description}</p><Link className="btn mt-6 bg-gold" href={`/product/${banner.slug}`}>See the detail</Link></div></div></section>}

      <Section title="Best sellers" sub="Loved by our customers" items={best} href="/shop?category=best-sellers" />
      <Section title="Featured collection" sub="Hand-picked for the season" items={featured} href="/shop" />
      <Section title="Trending now" sub="What is being ordered" items={trending} href="/shop?sort=popular" />

      <section className="wrap mt-16 grid gap-3 md:grid-cols-2">
        {[['barfili-1012', 'Barfili winter suits', 'barfili'], ['woven-paisley', 'The woven paisley edit', 'woven paisley']].map(([key, t, term]) => {
          const p = all.find((x) => x.group_key === key); return p?.image && (
          <Link key={key} href={`/shop?q=${encodeURIComponent(term)}`} className="relative block h-60 overflow-hidden rounded-2xl">
            <Image src={p.image} alt="" fill sizes="50vw" className="object-cover" />
            <span className="absolute inset-0 grid place-content-center bg-plum/55 text-center text-ivory"><span className="font-serif text-3xl">{t}</span><span className="mt-2 text-sm tracking-widest text-gold-light">EXPLORE</span></span></Link>);
        })}
      </section>

      {quotes.length > 0 && <section className="wrap mt-16"><h2 className="text-center">Kind words</h2><div className="rule" />
        <div className="grid gap-3 md:grid-cols-3">{quotes.map((t, i) => <figure key={i} className="card"><blockquote className="font-serif text-xl italic">{t.quote}</blockquote><figcaption className="mt-2 text-sm text-mauve">{t.name}</figcaption></figure>)}</div></section>}

      <section className="wrap mt-16 text-center"><h2>The lookbook</h2><div className="rule" />
        <div className="grid grid-cols-3 gap-1 md:grid-cols-6">{all.slice(-18, -12).map((p) => p.image && (
          <Link key={p.id} href={`/product/${p.slug}`} className="relative aspect-square overflow-hidden"><Image src={p.image} alt={p.name} fill sizes="(max-width:768px) 33vw, 16vw" className="object-cover transition hover:scale-110" /></Link>))}</div>
        {s.instagram && <a className="btn-line mt-5" href={s.instagram} target="_blank" rel="noopener">Follow us on Instagram</a>}
      </section>
    </>
  );
}
