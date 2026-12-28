import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { one } from '@/lib/db';
import { STATUSES, label } from '@/lib/format';
import { OrderView } from '@/components/OrderView';
import { ActionForm } from '@/components/ActionForm';
import { updateOrder } from '../../actions';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const o = /^\d{1,9}$/.test(id) ? await one('select * from orders where id=$1', [id]) : null;
  if (!o) notFound();
  return <div className="max-w-2xl">
    <ActionForm action={updateOrder} submit="Update order" className="card mb-4 grid gap-3"><input type="hidden" name="id" value={o.id} />
      <label><span className="lbl">Order status</span><select key={o.status} name="status" defaultValue={o.status} className="field">{STATUSES.filter((s) => s !== 'awaiting_payment').map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></label>
      {o.payment_method === 'cod' && o.payment_status !== 'paid' && <label className="flex items-center gap-2"><input type="checkbox" name="paid" className="size-5" />Cash received</label>}</ActionForm>
    <p className="mb-3 text-sm">{o.email}{o.note && ` · ${o.note}`}</p><OrderView o={o} /></div>;
}
