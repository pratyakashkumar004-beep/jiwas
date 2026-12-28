import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/catalog';
export const dynamic = 'force-dynamic';
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/account', '/checkout', '/cart', '/order/', '/api/cart'] }, sitemap: `${SITE}/sitemap.xml` };
}
