'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCart } from './cart';

export function Header({ categories, user }: { categories: { slug: string; name: string }[]; user: { name: string; admin: boolean } | null }) {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const links = [['/shop', 'Shop all'], ['/shop?category=new-arrivals', 'New arrivals'], ['/shop?category=best-sellers', 'Best sellers'],
    ...categories.map((c) => [`/shop?category=${c.slug}`, c.name]), ['/contact', 'Contact'], ['/track', 'Track order'],
    [user ? '/account' : '/login', user ? 'My account' : 'Sign in'], ...(user?.admin ? [['/admin', 'Admin']] : [])];
  return (
    <header className="sticky top-0 z-30 border-b border-blush bg-ivory/95 backdrop-blur">
      <div className="wrap flex h-16 items-center gap-3">
        <button className="min-h-11 min-w-11 text-2xl" aria-expanded={open} aria-controls="menu" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? '✕' : '☰'}</button>
        <Link href="/" className="flex items-center gap-2"><Image src="/brand/logo.png" alt="JIWA'S home" width={52} height={52} priority /></Link>
        <form action="/shop" role="search" className="ml-auto hidden md:block"><input name="q" aria-label="Search products" placeholder="Search suits, colours…" className="field w-64 rounded-full" /></form>
        <Link href="/shop#search" className="ml-auto grid min-h-11 place-items-center px-2 text-sm md:hidden">Search</Link>
        <Link href={user ? '/account' : '/login'} className="hidden px-2 text-sm md:block">{user ? 'Account' : 'Sign in'}</Link>
        <Link href="/cart" className="btn-line px-4">Bag ({count})</Link>
      </div>
      {open && <nav id="menu" className="wrap fade grid max-h-[75vh] overflow-auto pb-4 md:grid-cols-4">
        {links.map(([h, n]) => <Link key={h + n} href={h} onClick={() => setOpen(false)} className="border-b border-blush py-3">{n}</Link>)}</nav>}
    </header>
  );
}
