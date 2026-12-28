import { requireAdmin } from '@/lib/auth';
import { q } from '@/lib/db';
import { categories } from '@/lib/catalog';
import { ActionForm } from '@/components/ActionForm';
import { saveOffer } from '../actions';
export default async function Page() {
  await requireAdmin();
  const [offers, cats, products] = await Promise.all([q(`select o.*, to_char(starts_on,'DD Mon YYYY') s, to_char(ends_on,'DD Mon YYYY') e, coalesce(c.name,p.name,'Everything') target from offers o left join categories c on c.id=o.category_id left join products p on p.id=o.product_id order by o.id desc`), categories(), q('select id,name from products order by name')]);
  return <div className="max-w-xl"><h1 className="mb-4 !text-3xl">Discount offers</h1>
    <ActionForm action={saveOffer} submit="Create offer" className="card grid gap-3">
      <input name="name" required placeholder="Offer name" aria-label="Offer name" className="field" /><input name="percent" type="number" min="1" max="90" required placeholder="Discount %" aria-label="Discount percent" className="field" />
      <select name="target" aria-label="Applies to" className="field"><option value="">Everything</option>{cats.map((c) => <option key={c.id} value={`c:${c.id}`}>Category: {c.name}</option>)}{products.map((p) => <option key={p.id} value={`p:${p.id}`}>{p.name}</option>)}</select>
      <label><span className="lbl">Starts (optional)</span><input type="date" name="starts" className="field" /></label><label><span className="lbl">Ends (optional)</span><input type="date" name="ends" className="field" /></label></ActionForm>
    {offers.map((o) => <div key={o.id} className="card mt-3"><b>{o.name}</b> · {o.percent}% · {o.target} · {o.active ? 'On' : 'Off'}<p className="text-sm text-mauve">{o.s ?? 'Now'} to {o.e ?? 'no end'}</p>
      <div className="mt-2 flex gap-2">{[['toggle', o.active ? 'Turn off' : 'Turn on'], ['delete', 'Delete']].map(([d, t]) => <ActionForm key={d} action={saveOffer} submit={t} buttonClass="btn-line"><input type="hidden" name="id" value={o.id} /><input type="hidden" name="do" value={d} /></ActionForm>)}</div></div>)}</div>;
}
