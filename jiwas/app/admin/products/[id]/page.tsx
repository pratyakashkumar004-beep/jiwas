import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { categories } from '@/lib/catalog';
import { ActionForm } from '@/components/ActionForm';
import { saveProduct, deleteProduct, imageAction } from '../../actions';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const p = id === 'new' ? { active: true, is_new: true, sizes: ['Unstitched'], specs: {} } as any : /^\d{1,9}$/.test(id) ? await one('select * from products where id=$1', [id]) : null;
  if (!p) notFound();
  const [cats, mine, images] = await Promise.all([categories(), q('select category_id from product_categories where product_id=$1', [p.id ?? 0]), q('select * from product_images where product_id=$1 order by sort,id', [p.id ?? 0])]);
  const field = (name: string, label: string, value: unknown, extra: object = {}) => <label><span className="lbl">{label}</span><input name={name} defaultValue={value == null ? '' : String(value)} className="field" {...extra} /></label>;
  return <div className="max-w-2xl"><h1 className="mb-4 !text-3xl">{p.id ? p.name : 'New product'}</h1>
    {p.id && <p className="mb-4"><Link className="underline" href={`/product/${p.slug}`}>View in shop</Link></p>}
    {images.length > 0 && <ul className="mb-5 flex flex-wrap gap-3">{images.map((i) => <li key={i.id} className="text-center text-xs">
      <Image src={i.url} alt={i.alt} width={100} height={125} className="rounded-lg object-cover" />
      <form action={imageAction} className="mt-1 flex justify-center gap-3"><input type="hidden" name="image" value={i.id} />
        <button name="do" value="first" className="min-h-9 underline">Main</button><button name="do" value="delete" className="min-h-9 text-red-700 underline">Delete</button></form></li>)}</ul>}
    <ActionForm action={saveProduct} submit="Save product">
      <input type="hidden" name="id" value={p.id ?? ''} />
      {field('name', 'Name', p.name, { required: true })}
      <label><span className="lbl">Description</span><textarea name="description" rows={3} defaultValue={p.description} className="field" /></label>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {field('price', 'Price ₹', p.price ? p.price / 100 : '', { type: 'number', step: '0.01', min: 1 })}
        {field('sale_price', 'Sale price ₹', p.sale_price ? p.sale_price / 100 : '', { type: 'number', step: '0.01', min: 1 })}
        {field('stock', 'Stock', p.stock, { type: 'number', min: 0 })}
        {field('sizes', 'Sizes (comma separated)', p.sizes.join(', '), { required: true })}
        {field('color', 'Colour', p.color)}
        {field('group_key', 'Colour group (same text links colours)', p.group_key)}</div>
      <label><span className="lbl">Specifications, one per line as Name: value</span><textarea name="specs" rows={4} defaultValue={Object.entries(p.specs).map(([k, v]) => `${k}: ${v}`).join('\n')} className="field" /></label>
      <fieldset className="flex flex-wrap gap-4"><legend className="lbl">Categories</legend>{cats.map((c) => <label key={c.id} className="flex min-h-9 items-center gap-2"><input type="checkbox" name="categories" value={c.id} defaultChecked={mine.some((m) => m.category_id === c.id)} />{c.name}</label>)}</fieldset>
      <fieldset className="flex flex-wrap gap-4"><legend className="lbl">Display</legend>{[['active', 'Visible in shop'], ['is_new', 'New arrival'], ['is_bestseller', 'Best seller'], ['is_featured', 'Featured']].map(([k, t]) => <label key={k} className="flex min-h-9 items-center gap-2"><input type="checkbox" name={k} defaultChecked={p[k]} />{t}</label>)}</fieldset>
      <label><span className="lbl">Add photographs (JPG/PNG/WebP, under 4 MB per save)</span><input type="file" name="photos" multiple accept="image/jpeg,image/png,image/webp" className="field" /></label>
    </ActionForm>
    {p.id && <div className="mt-8"><ActionForm action={deleteProduct} submit="Delete product" buttonClass="btn-line" confirm="Delete this product permanently?"><input type="hidden" name="id" value={p.id} /></ActionForm></div>}
  </div>;
}
