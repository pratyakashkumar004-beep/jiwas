import { requireAdmin } from '@/lib/auth';
import { q } from '@/lib/db';
import { inboxAction } from '../actions';
export default async function Page() {
  await requireAdmin();
  const [msgs, subs] = await Promise.all([q('select * from messages order by handled, id desc limit 200'), q('select email from subscribers order by created_at desc')]);
  return <div className="max-w-2xl"><h1 className="mb-4 !text-3xl">Messages</h1>{msgs.length === 0 && <p className="card">No messages.</p>}
    {msgs.map((m) => <div key={m.id} className={`card mb-2 ${m.handled ? 'opacity-60' : ''}`}><b>{m.name}</b> · <a className="underline" href={`mailto:${m.email}`}>{m.email}</a> {m.phone}<p className="my-2 whitespace-pre-line">{m.body}</p>
      <form action={inboxAction}><input type="hidden" name="id" value={m.id} /><button className="btn-line">{m.handled ? 'Mark unread' : 'Mark handled'}</button></form></div>)}
    <h2 className="mb-2 mt-8 !text-2xl">Newsletter ({subs.length})</h2><p className="card break-all text-sm">{subs.map((s) => s.email).join(', ') || 'No subscribers yet.'}</p></div>;
}
