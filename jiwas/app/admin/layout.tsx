import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
export const metadata = { title: 'Admin', robots: { index: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <div className="wrap py-6">
    <nav aria-label="Admin" className="mb-6 flex gap-2 overflow-x-auto pb-2">{[['', 'Overview'], ['products', 'Products'], ['pricing', 'Price & stock'], ['orders', 'Orders'], ['categories', 'Categories'], ['offers', 'Offers'], ['customers', 'Customers'], ['inbox', 'Inbox'], ['settings', 'Settings']].map(([h, n]) =>
      <Link key={n} href={`/admin/${h}`} className="btn-line shrink-0">{n}</Link>)}</nav>{children}</div>;
}
