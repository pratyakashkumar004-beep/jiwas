import type { MetadataRoute } from 'next';
import { listProducts, categories, SITE } from '@/lib/catalog';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [p, c] = await Promise.all([listProducts({}, 5000), categories()]);
  return [...['', '/shop', '/contact', ...c.map((x) => `/shop?category=${x.slug}`)].map((u) => ({ url: SITE + u })), ...p.map((x) => ({ url: `${SITE}/product/${x.slug}` }))];
}
