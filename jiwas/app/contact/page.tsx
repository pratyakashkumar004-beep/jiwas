import { settings } from '@/lib/catalog';
import { ActionForm } from '@/components/ActionForm';
import { contact } from '../actions';
export const metadata = { title: 'Contact us', description: "Reach JIWA'S and read answers to common questions." };
export default async function Page() {
  const s = await settings();
  const faq = (s.faq ?? '').split('\n').map((l) => l.split('|')).filter((x) => x.length > 1);
  return <div className="wrap max-w-2xl py-8"><h1 className="text-center">Contact us</h1><div className="rule" />
    <div className="my-5 flex flex-wrap justify-center gap-3">
      {s.whatsapp && <a className="btn" href={`https://wa.me/${s.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener">WhatsApp</a>}
      {s.email && <a className="btn-line" href={`mailto:${s.email}`}>Email us</a>}
      {s.instagram && <a className="btn-line" href={s.instagram} target="_blank" rel="noopener">Instagram</a>}
    </div>
    <ActionForm action={contact} submit="Send message">
      <label><span className="lbl">Name</span><input name="name" required className="field" /></label>
      <label><span className="lbl">Email</span><input name="email" type="email" required className="field" /></label>
      <label><span className="lbl">Phone (optional)</span><input name="phone" type="tel" className="field" /></label>
      <label><span className="lbl">Message</span><textarea name="body" required rows={5} className="field" /></label></ActionForm>
    {faq.length > 0 && <section className="mt-10"><h2 className="mb-3">Questions, answered</h2>{faq.map(([a, b], i) => <details key={i} className="card mt-2"><summary className="cursor-pointer">{a}</summary><p className="mt-2 text-sm text-mauve">{b}</p></details>)}</section>}
  </div>;
}
