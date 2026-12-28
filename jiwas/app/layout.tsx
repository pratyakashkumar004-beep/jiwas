import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/jost/400.css';
import '@fontsource/jost/500.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { CartProvider } from '@/components/cart';
import { ActionForm } from '@/components/ActionForm';
import { categories, settings, SITE } from '@/lib/catalog';
import { currentUser } from '@/lib/auth';
import { subscribe } from './actions';
import { POLICIES } from '@/lib/policies';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "JIWA'S | Indian Women's Fashion Boutique", template: "%s | JIWA'S" },
  description: "Shop suit sets and ethnic wear from JIWA'S, an Indian women's fashion boutique.",
  openGraph: { siteName: "JIWA'S", type: 'website', images: ['/brand/og.jpg'] },
};
export const viewport: Viewport = { themeColor: '#3a162c' };

export default async function Root({ children }: { children: React.ReactNode }) {
  const [cats, s, user] = await Promise.all([categories(), settings(), currentUser()]);
  return (
    <html lang="en-IN">
      <body>
        <CartProvider>
          <a href="#main" className="sr-only focus:not-sr-only">Skip to content</a>
          <Header categories={cats} user={user ? { name: user.name, admin: user.role === 'admin' } : null} />
          <main id="main" className="min-h-[60vh]">{children}</main>
          <footer className="mt-16 bg-plum pb-28 pt-12 text-blush md:pb-12">
            <div className="wrap grid gap-8 md:grid-cols-4">
              <div>
                <Image src="/brand/logo.png" alt="JIWA'S" width={120} height={120} />
                <p className="mt-3 font-serif text-xl italic">Elegance in every thread</p>
              </div>
              <nav aria-label="Shop" className="grid content-start gap-2 text-sm"><h3>Shop</h3>
                <Link href="/shop">All products</Link>{cats.slice(0, 4).map((c) => <Link key={c.id} href={`/shop?category=${c.slug}`}>{c.name}</Link>)}</nav>
              <nav aria-label="Help" className="grid content-start gap-2 text-sm"><h3>Help</h3>
                <Link href="/contact">Contact &amp; FAQ</Link><Link href="/track">Track order</Link><Link href="/account">My account</Link>
                {Object.entries(POLICIES).map(([k, t]) => s[`policy_${k}`] && <Link key={k} href={`/policies/${k}`}>{t}</Link>)}
                {s.instagram && <a href={s.instagram} rel="noopener" target="_blank">Instagram</a>}</nav>
              <div><h3>Newsletter</h3>
                <ActionForm action={subscribe} submit="Subscribe" className="mt-3 grid gap-3" buttonClass="btn bg-gold">
                  <label className="sr-only" htmlFor="nl">Email</label><input id="nl" name="email" type="email" required className="field" placeholder="Your email" />
                </ActionForm></div>
            </div>
            <p className="wrap mt-8 text-xs text-mauve">© {new Date().getFullYear()} JIWA&apos;S. All rights reserved.</p>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
