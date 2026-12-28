import { requireAdmin } from '@/lib/auth';
import { q } from '@/lib/db';
import { settings } from '@/lib/catalog';
import { ActionForm } from '@/components/ActionForm';
import { saveSettings, saveTestimonial } from '../actions';
import { POLICIES } from '@/lib/policies';
export default async function Page() {
  await requireAdmin();
  const [s, quotes] = await Promise.all([settings(), q('select * from testimonials order by id desc')]);
  const input = (name: string, label: string, ph = '') => <label><span className="lbl">{label}</span><input name={name} defaultValue={s[name]} placeholder={ph} className="field" /></label>;
  return <div className="max-w-xl"><h1 className="mb-4 !text-3xl">Store settings</h1>
    <ActionForm action={saveSettings} submit="Save settings">
      {input('whatsapp', 'WhatsApp number with country code', '91XXXXXXXXXX')}{input('email', 'Contact email')}{input('instagram', 'Instagram profile link', 'https://instagram.com/…')}
      {input('shipping_fee', 'Delivery fee ₹ (blank = "to be confirmed", 0 = free)')}{input('free_shipping_above', 'Free delivery above ₹ (optional)')}
      <label><span className="lbl">Delivery information</span><textarea name="delivery_info" rows={3} defaultValue={s.delivery_info} className="field" /></label>
      <label><span className="lbl">Cash on Delivery</span><select name="cod_enabled" defaultValue={s.cod_enabled} className="field"><option value="yes">Enabled</option><option value="no">Disabled</option></select></label>
      <label><span className="lbl">FAQ, one per line as Question|Answer</span><textarea name="faq" rows={8} defaultValue={s.faq} className="field" /></label>
      {Object.entries(POLICIES).map(([k, t]) => <label key={k}><span className="lbl">{t} (blank = not shown)</span><textarea name={`policy_${k}`} rows={5} defaultValue={s[`policy_${k}`]} className="field" /></label>)}</ActionForm>
    <h2 className="mb-2 mt-10 !text-2xl">Customer testimonials</h2><p className="mb-3 text-sm">Add only real words from real customers.</p>
    <ActionForm action={saveTestimonial} submit="Publish testimonial" className="card grid gap-3"><input name="name" placeholder="Customer name" aria-label="Customer name" className="field" /><textarea name="quote" placeholder="What they said" aria-label="Quote" className="field" /></ActionForm>
    {quotes.map((t) => <div key={t.id} className="card mt-2"><p>{t.quote} — {t.name} ({t.published ? 'shown' : 'hidden'})</p><div className="mt-2 flex gap-2">{[['toggle', t.published ? 'Hide' : 'Show'], ['delete', 'Delete']].map(([d, l]) => <ActionForm key={d} action={saveTestimonial} submit={l} buttonClass="btn-line"><input type="hidden" name="id" value={t.id} /><input type="hidden" name="do" value={d} /></ActionForm>)}</div></div>)}</div>;
}
