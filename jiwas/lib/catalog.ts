import 'server-only';
import { cache } from 'react';
import { q, one } from './db';

export type Product = {
  id: number; slug: string; name: string; description: string; price: number | null; sale_price: number | null; stock: number | null;
  sizes: string[]; color: string; group_key: string | null; specs: Record<string, string>; active: boolean; is_new: boolean; is_bestseller: boolean;
  is_featured: boolean; final: number | null; image: string | null; hover: string | null; sold: number;
};
/** Effective price = lowest of list price, sale price and any running offer. Always computed on the server. */
export const SELECT = `
select p.*,
  case when p.price is null then null else least(p.price, coalesce(p.sale_price,p.price), coalesce((
    select min(round(p.price*(100-o.percent)/100.0))::int from offers o where o.active
      and (o.starts_on is null or o.starts_on<=current_date) and (o.ends_on is null or o.ends_on>=current_date)
      and (o.product_id is null or o.product_id=p.id)
      and (o.category_id is null or exists(select 1 from product_categories x where x.product_id=p.id and x.category_id=o.category_id))), p.price)) end as final,
  (select url from product_images i where i.product_id=p.id order by sort,id limit 1) as image,
  (select url from product_images i where i.product_id=p.id order by sort,id offset 1 limit 1) as hover,
  coalesce((select sum(t.qty)::int from order_items t join orders o on o.id=t.order_id where t.product_id=p.id and o.status not in('cancelled','awaiting_payment')),0) as sold
from products p`;

export type Filters = { q?: string; category?: string; color?: string; min?: string; max?: string; available?: string; new?: string; sort?: string };
export async function listProducts(f: Filters = {}, limit = 200) {
  const where = ['active'];
  const args: unknown[] = [];
  const add = (v: unknown) => `$${args.push(v)}`;
  if (f.q) { const a = add(`%${f.q.slice(0, 80).replace(/[\\%_]/g, '\\$&')}%`); where.push(`(name ilike ${a} or description ilike ${a} or color ilike ${a})`); }
  if (f.category === 'new-arrivals') where.push('is_new');
  else if (f.category === 'best-sellers') where.push('(is_bestseller or sold>0)');
  else if (f.category) where.push(`exists(select 1 from product_categories x join categories c on c.id=x.category_id where x.product_id=s.id and c.slug=${add(f.category)})`);
  if (f.color) where.push(`color=${add(f.color)}`);
  if (Number(f.min) > 0) where.push(`final>=${add(Math.min(Math.round(Number(f.min) * 100), 2e9))}`);
  if (Number(f.max) > 0) where.push(`final<=${add(Math.min(Math.round(Number(f.max) * 100), 2e9))}`);
  if (f.available) where.push('stock>0 and final is not null');
  if (f.new) where.push('is_new');
  const order = ({ 'price-asc': 'final asc nulls last', 'price-desc': 'final desc nulls last', popular: 'sold desc, is_bestseller desc' } as Record<string, string>)[f.sort ?? ''] ?? 'created_at desc';
  return q<Product>(`select * from (${SELECT}) s where ${where.join(' and ')} order by ${order}, id limit ${add(limit)}`, args);
}
export const getProduct = cache(async (slug: string) => one<Product>(`select * from (${SELECT}) s where slug=$1 and active`, [slug]));
export const categories = cache(async () => q<{ id: number; slug: string; name: string; sort: number }>('select * from categories order by sort,name'));
export const settings = cache(async () => Object.fromEntries((await q('select * from settings')).map((r) => [r.key, r.value])) as Record<string, string>);
export const SITE = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
