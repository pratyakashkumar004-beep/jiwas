'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import sharp from 'sharp';
import { q, one, tx } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { restock } from '@/lib/orders';
import { STATUSES } from '@/lib/format';
import { POLICIES } from '@/lib/policies';
import { hashPassword } from '@/lib/password';
import type { State } from '@/components/ActionForm';

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
const done = (ok = 'Saved.'): State => { revalidatePath('/', 'layout'); return { ok }; };
/** '' means "not set". */
function money(v: string) { if (!v) return null; const n = Math.round(Number(v) * 100); if (!(n > 0 && n <= 1e9)) throw new Error('Prices must be positive numbers.'); return n; }
function count(v: string) { if (!v) return null; const n = Number(v); if (!(Number.isInteger(n) && n >= 0 && n <= 1e6)) throw new Error('Stock must be a whole number, 0 or more.'); return n; }
function prices(price: string, sale: string) {
  const p = money(price), s = money(sale);
  if (s && (!p || s >= p)) throw new Error('Sale price must be lower than the price.');
  return [p, s];
}

export async function saveProduct(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = Number(f.get('id')) || null;
  let newId = id;
  try {
    const name = str(f, 'name');
    if (name.length < 2) return { error: 'Enter a product name.' };
    const [price, sale] = prices(str(f, 'price'), str(f, 'sale_price'));
    const sizes = str(f, 'sizes').split(',').map((s) => s.trim().slice(0, 40)).filter(Boolean);
    if (!sizes.length) return { error: 'Enter at least one size (e.g. Unstitched).' };
    const specs = Object.fromEntries(str(f, 'specs').split('\n').map((l) => [l.split(':')[0].trim(), l.split(':').slice(1).join(':').trim()]).filter(([k, v]) => k && v));
    const files = f.getAll('photos').filter((x): x is File => x instanceof File && x.size > 0);
    const photos = await Promise.all(files.map(async (x) => {
      // Re-encoding validates the file is a real image and strips location metadata.
      try { return await sharp(Buffer.from(await x.arrayBuffer())).rotate().resize(1600, 2000, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer(); }
      catch { throw new Error(`${x.name} is not a supported image (use JPG, PNG or WebP).`); }
    }));
    const vals = [name, str(f, 'description'), price, sale, count(str(f, 'stock')), sizes, str(f, 'color'), str(f, 'group_key') || null, specs,
      f.has('active'), f.has('is_new'), f.has('is_bestseller'), f.has('is_featured')];
    newId = await tx(async (c) => {
      let pid = id;
      if (pid) await c.query(`update products set name=$1,description=$2,price=$3,sale_price=$4,stock=$5,sizes=$6,color=$7,group_key=$8,specs=$9,active=$10,is_new=$11,is_bestseller=$12,is_featured=$13 where id=$14`, [...vals, pid]);
      else {
        let slug = slugify(name);
        if ((await c.query('select 1 from products where slug=$1', [slug])).rowCount) slug += '-' + Date.now().toString(36);
        pid = (await c.query(`insert into products(name,description,price,sale_price,stock,sizes,color,group_key,specs,active,is_new,is_bestseller,is_featured,slug) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) returning id`, [...vals, slug])).rows[0].id;
      }
      await c.query('delete from product_categories where product_id=$1', [pid]);
      for (const cat of f.getAll('categories')) await c.query('insert into product_categories values($1,$2)', [pid, Number(cat)]);
      let sort = (await c.query('select coalesce(max(sort),0)::int n from product_images where product_id=$1', [pid])).rows[0].n;
      for (const data of photos) {
        const up = (await c.query('insert into uploads(data) values($1) returning id', [data])).rows[0].id;
        await c.query('insert into product_images(product_id,url,alt,sort) values($1,$2,$3,$4)', [pid, `/api/img/${up}`, name, ++sort]);
      }
      return pid;
    });
  } catch (e) { return { error: (e as Error).message }; }
  revalidatePath('/', 'layout');
  if (!id) redirect(`/admin/products/${newId}`);
  return { ok: 'Product saved.' };
}
export async function imageAction(f: FormData) {
  await requireAdmin();
  const img = await one('select * from product_images where id=$1', [Number(f.get('image'))]);
  if (!img) return;
  if (f.get('do') === 'first') await q('update product_images set sort=(select min(sort)-1 from product_images where product_id=$2) where id=$1', [img.id, img.product_id]);
  else {
    await q('delete from product_images where id=$1', [img.id]);
    const up = img.url.match(/^\/api\/img\/(\d+)$/);
    if (up) await q('delete from uploads where id=$1', [Number(up[1])]);
  }
  revalidatePath('/', 'layout');
}
export async function deleteProduct(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = Number(f.get('id'));
  await q(`delete from uploads where '/api/img/'||id in (select url from product_images where product_id=$1)`, [id]);
  await q('delete from products where id=$1', [id]);
  revalidatePath('/', 'layout');
  redirect('/admin/products');
}
export async function savePricing(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const all = str(f, 'all_price'), allStock = str(f, 'all_stock');
  try {
    await tx(async (c) => {
      for (const id of f.getAll('id').map(Number)) {
        const picked = f.has(`pick_${id}`);
        let price = str(f, `price_${id}`), stock = str(f, `stock_${id}`);
        if (picked && all) price = all;
        if (picked && allStock) stock = allStock;
        const [p, s] = prices(price, str(f, `sale_${id}`));
        await c.query('update products set price=$2,sale_price=$3,stock=$4 where id=$1', [id, p, s, count(stock)]);
      }
    });
  } catch (e) { return { error: (e as Error).message }; }
  return done('Prices and stock saved.');
}
export async function saveCategory(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = Number(f.get('id')), name = str(f, 'name'), sort = Number(f.get('sort')) || 0;
  if (f.get('do') === 'delete') { await q('delete from categories where id=$1', [id]); return done('Deleted.'); }
  if (name.length < 2) return { error: 'Enter a name.' };
  if (id) await q('update categories set name=$2,sort=$3 where id=$1', [id, name, sort]);
  else {
    const slug = slugify(name);
    if (['new-arrivals', 'best-sellers'].includes(slug) || !(await one('insert into categories(slug,name,sort) values($1,$2,$3) on conflict do nothing returning id', [slug, name, sort]))) return { error: 'That category already exists.' };
  }
  return done();
}
export async function saveOffer(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = Number(f.get('id'));
  if (id) {
    if (f.get('do') === 'delete') await q('delete from offers where id=$1', [id]); else await q('update offers set active=not active where id=$1', [id]);
    return done();
  }
  const percent = Number(f.get('percent')), [kind, target] = str(f, 'target').split(':');
  if (!str(f, 'name') || !(Number.isInteger(percent) && percent >= 1 && percent <= 90)) return { error: 'Enter a name and a discount from 1 to 90.' };
  await q('insert into offers(name,percent,category_id,product_id,starts_on,ends_on) values($1,$2,$3,$4,$5,$6)',
    [str(f, 'name'), percent, kind === 'c' ? Number(target) : null, kind === 'p' ? Number(target) : null, str(f, 'starts') || null, str(f, 'ends') || null]);
  return done('Offer created.');
}
export async function updateOrder(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = Number(f.get('id')), status = str(f, 'status');
  if (!STATUSES.includes(status as never) || status === 'awaiting_payment') return { error: 'Choose a status.' };
  const error = await tx(async (c) => {
    const o = (await c.query('select * from orders where id=$1 for update', [id])).rows[0];
    if (!o) return 'Order not found.';
    if (o.status === 'cancelled' && status !== 'cancelled') return 'A cancelled order cannot be reopened.';
    if (o.status === 'awaiting_payment' && status !== 'cancelled') return 'This order is unpaid. It can only be cancelled.';
    if (status === 'cancelled') await restock(c, id);
    let pay = o.payment_status;
    if (o.payment_method === 'cod' && f.has('paid')) pay = 'paid';
    await c.query('update orders set status=$2,payment_status=$3 where id=$1', [id, status, pay]);
    if (status !== o.status) await c.query('insert into order_events(order_id,status) values($1,$2)', [id, status]);
  });
  return error ? { error } : done('Order updated.');
}
export async function saveCustomer(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = Number(f.get('id'));
  await q(`update users set name=$2,phone=$3,blocked=$4 where id=$1 and role='customer'`, [id, str(f, 'name'), str(f, 'phone'), f.has('blocked')]);
  const password = String(f.get('password') ?? '');
  if (password) {
    if (password.length < 8 || password.length > 100) return { error: 'Temporary password needs 8 to 100 characters.' };
    await q(`update users set password_hash=$2 where id=$1 and role='customer'`, [id, hashPassword(password)]);
  }
  if (password || f.has('blocked')) await q('delete from sessions where user_id=$1', [id]);
  return done(password ? 'Saved. Share the temporary password with the customer.' : 'Saved.');
}
export async function inboxAction(f: FormData) {
  await requireAdmin();
  await q('update messages set handled=not handled where id=$1', [Number(f.get('id'))]);
  revalidatePath('/admin/inbox');
}
export async function saveTestimonial(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = Number(f.get('id'));
  if (id) {
    if (f.get('do') === 'delete') await q('delete from testimonials where id=$1', [id]); else await q('update testimonials set published=not published where id=$1', [id]);
    return done();
  }
  if (!str(f, 'name') || !str(f, 'quote')) return { error: 'Enter the customer name and their words.' };
  await q('insert into testimonials(name,quote,published) values($1,$2,true)', [str(f, 'name'), str(f, 'quote')]);
  return done('Published.');
}
export async function saveSettings(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const insta = str(f, 'instagram');
  if (insta && !insta.startsWith('https://')) return { error: 'Instagram link must start with https://' };
  for (const k of ['shipping_fee', 'free_shipping_above']) if (str(f, k) && !(Number(str(f, k)) >= 0)) return { error: 'Delivery amounts must be numbers.' };
  for (const k of ['whatsapp', 'email', 'instagram', 'delivery_info', 'shipping_fee', 'free_shipping_above', 'cod_enabled', 'faq', ...Object.keys(POLICIES).map((k) => `policy_${k}`)])
    await q('insert into settings values($1,$2) on conflict(key) do update set value=$2', [k, str(f, k).replace(/\r/g, '')]);
  return done();
}
