import Link from 'next/link';
import Image from 'next/image';
import { requireAdmin } from '@/lib/auth';
import { q } from '@/lib/db';
import { SELECT, type Product } from '@/lib/catalog';
import { inr } from '@/lib/format';
export default async function Page() {
  await requireAdmin();
  const items = await q<Product>(`select * from (${SELECT}) s order by id`);
  return <><div className="mb-4 flex justify-between"><h1 className="!text-3xl">Products ({items.length})</h1><Link className="btn" href="/admin/products/new">Add product</Link></div>
    <ul className="grid gap-2 md:grid-cols-2">{items.map((p) => <li key={p.id}><Link href={`/admin/products/${p.id}`} className="card flex items-center gap-3">
      {p.image && <Image src={p.image} alt="" width={56} height={70} className="rounded object-cover" />}
      <span><b>{p.name}</b><br /><span className="text-sm text-mauve">{p.price ? inr(p.price) : 'No price'} · {p.stock == null ? 'No stock set' : `${p.stock} in stock`}{!p.active && ' · Hidden'}</span></span></Link></li>)}</ul></>;
}
