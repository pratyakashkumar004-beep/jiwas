import { q } from '@/lib/db';
import { SELECT, settings } from '@/lib/catalog';
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get('ids') ?? '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0 && n < 2e9).slice(0, 40);
  const [products, s] = await Promise.all([q(`select id,slug,name,image,price,final,stock,sizes from (${SELECT}) s where id=any($1) and active`, [ids]), settings()]);
  return Response.json({ products, shippingFee: s.shipping_fee ? Math.round(Number(s.shipping_fee) * 100) : null, freeAbove: Number(s.free_shipping_above || 0) * 100, cod: s.cod_enabled !== 'no' });
}
