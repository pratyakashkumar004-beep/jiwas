import { redirect } from 'next/navigation';
import { one } from '@/lib/db';
import { limited, clientIp } from '@/lib/auth';
import { phone } from '@/lib/validate';
import { ActionForm, type State } from '@/components/ActionForm';
export const metadata = { title: 'Track your order' };
async function track(_: State, f: FormData): Promise<State> {
  'use server';
  if (await limited(`track:${await clientIp()}`, 15, 15)) return { error: 'Too many attempts. Try later.' };
  const id = Number(String(f.get('number')).trim().replace(/^JW/i, ''));
  const p = phone.safeParse(f.get('phone'));
  const o = Number.isInteger(id) && id > 0 && id < 2e9 && p.success ? await one('select token from orders where id=$1 and phone=$2', [id, p.data]) : null;
  if (!o) return { error: 'No order matches those details.' };
  redirect(`/order/${o.token}`);
}
export default function Page() {
  return <div className="wrap max-w-md py-10"><h1 className="mb-4 !text-3xl">Track your order</h1>
    <ActionForm action={track} submit="Find order"><label><span className="lbl">Order number</span><input name="number" required className="field" placeholder="JW1" /></label>
      <label><span className="lbl">Mobile number used</span><input name="phone" type="tel" required className="field" /></label></ActionForm></div>;
}
