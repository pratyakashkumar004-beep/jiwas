import { requireAdmin } from '@/lib/auth';
import { categories } from '@/lib/catalog';
import { ActionForm } from '@/components/ActionForm';
import { saveCategory } from '../actions';
export default async function Page() {
  await requireAdmin();
  const cats = await categories();
  return <div className="max-w-xl"><h1 className="mb-4 !text-3xl">Categories</h1>
    {[...cats, { id: 0, name: '', sort: cats.length }].map((c) => <div key={c.id} className="card mb-2">
      <ActionForm action={saveCategory} submit={c.id ? 'Save' : 'Add category'} className="grid grid-cols-[1fr_5rem_auto] gap-2"><input type="hidden" name="id" value={c.id} />
        <input name="name" defaultValue={c.name} aria-label="Name" placeholder="New category" className="field" /><input name="sort" type="number" defaultValue={c.sort} aria-label="Order" className="field" /></ActionForm>
      {c.id > 0 && <ActionForm action={saveCategory} submit="Delete" buttonClass="text-sm text-red-700 underline min-h-9" confirm={`Delete ${c.name}? Products stay.`} className="mt-1"><input type="hidden" name="id" value={c.id} /><input type="hidden" name="do" value="delete" /></ActionForm>}</div>)}</div>;
}
