import { readFileSync } from 'node:fs';
import { pool, tx } from '../lib/db';

const seed = JSON.parse(readFileSync('db/seed.json', 'utf8'));
const cats = [['womens-suits', "Women's Suits"], ['kurta-sets', 'Kurta Sets'], ['ethnic-wear', 'Ethnic Wear'], ['jewellery', 'Jewellery'], ['rings', 'Rings'], ['bangles', 'Bangles'], ['necklaces', 'Necklaces']];
const faq = `Is the suit stitched?|Each product page lists the available size. "Unstitched" means you receive fabric to be tailored.
Will the colour match the photo?|Photos are taken of the actual fabric; screens and lighting can shift shades slightly.
How do I track my order?|Use Track Order with your order number and phone number, or sign in to see your order history.`;

await pool().query(readFileSync('db/schema.sql', 'utf8'));
await tx(async (c) => {
  for (const [i, [slug, name]] of cats.entries()) await c.query('insert into categories(slug,name,sort) values($1,$2,$3) on conflict(slug) do nothing', [slug, name, i]);
  await c.query(`insert into settings values('faq',$1),('cod_enabled','yes') on conflict do nothing`, [faq]);
  const has = (await c.query('select count(*)::int n from products')).rows[0].n;
  if (has) return console.log('Products already present: catalogue not re-imported.');
  let i = 0;
  for (const p of seed) {
    const id = (await c.query(
      `insert into products(slug,name,description,color,group_key,specs,is_new,is_featured,created_at) values($1,$2,$3,$4,$5,$6,true,$7,now()-make_interval(secs=>$8)) returning id`,
      [p.slug, p.name, p.description, p.color, p.group, p.specs, i % 6 === 0, i++])).rows[0].id;
    for (const [n, img] of p.images.entries()) await c.query('insert into product_images(product_id,url,alt,sort) values($1,$2,$3,$4)', [id, img.url, img.alt, n]);
    await c.query(`insert into product_categories select $1,id from categories where slug in('womens-suits','ethnic-wear')`, [id]);
  }
  console.log(`Imported ${seed.length} products (no prices or stock: set them in /admin/pricing).`);
});
await pool().end();
