import { requireAdmin } from '@/lib/auth';
import { q } from '@/lib/db';
import { ActionForm } from '@/components/ActionForm';
import { saveCustomer } from '../actions';
export default async function Page() {
  await requireAdmin();
  const rows = await q(`select u.id,u.name,u.email,u.phone,u.blocked,count(o.id)::int n from users u left join orders o on o.user_id=u.id where u.role='customer' group by u.id order by u.id desc limit 300`);
  return <div className="max-w-xl"><h1 className="mb-4 !text-3xl">Customers</h1>{rows.length === 0 && <p className="card">No registered customers yet.</p>}
    {rows.map((u) => <details key={u.id} className="card mb-2"><summary>{u.name} · {u.email} · {u.n} orders{u.blocked && ' · Blocked'}</summary>
      <ActionForm action={saveCustomer} submit="Save" className="mt-3 grid gap-2"><input type="hidden" name="id" value={u.id} /><input name="name" defaultValue={u.name} aria-label="Name" className="field" /><input name="phone" defaultValue={u.phone} aria-label="Phone" className="field" />
        <input name="password" type="text" minLength={8} autoComplete="off" placeholder="New temporary password (if forgotten)" aria-label="New temporary password" className="field" />
        <label className="flex items-center gap-2"><input type="checkbox" name="blocked" defaultChecked={u.blocked} />Block sign-in</label></ActionForm></details>)}</div>;
}
