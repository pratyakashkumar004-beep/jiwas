import Image from 'next/image';
import { requireAdmin } from '@/lib/auth';
import { q } from '@/lib/db';
import { SELECT, type Product } from '@/lib/catalog';
import { ActionForm } from '@/components/ActionForm';
import { savePricing } from '../actions';
export default async function Page() {
  await requireAdmin();
  const items = await q<Product>(`select * from (${SELECT}) s order by id`);
  const num = (name: string, v: number | null, label: string) => <label className="text-xs text-mauve">{label}<input key={String(v)} name={name} type="number" min="0" step="any" defaultValue={v ?? ''} className="field !min-h-10 !px-2" /></label>;
  return <><h1 className="mb-2 !text-3xl">Price &amp; stock</h1>
    <p className="mb-4 text-sm">Tick pieces and fill the two top boxes to apply one price or stock to all ticked.</p>
    <ActionForm action={savePricing} submit="Save all">
      <div className="card grid grid-cols-2 gap-3"><label><span className="lbl">Price ₹ for ticked</span><input name="all_price" type="number" min="1" step="any" className="field" /></label><label><span className="lbl">Stock for ticked</span><input name="all_stock" type="number" min="0" className="field" /></label></div>
      {items.map((p) => <div key={p.id} className="card grid grid-cols-3 items-end gap-2 md:grid-cols-[1fr_8rem_8rem_8rem]">
        <label className="col-span-3 flex items-center gap-3 md:col-span-1"><input type="hidden" name="id" value={p.id} /><input type="checkbox" name={`pick_${p.id}`} className="size-5" />
          {p.image && <Image src={p.image} alt="" width={44} height={55} className="rounded object-cover" />}<span className="text-sm">{p.name}</span></label>
        {num(`price_${p.id}`, p.price && p.price / 100, 'Price ₹')}{num(`sale_${p.id}`, p.sale_price && p.sale_price / 100, 'Sale ₹')}{num(`stock_${p.id}`, p.stock, 'Stock')}</div>)}
    </ActionForm></>;
}
