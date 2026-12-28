// End-to-end run against a running server and a DISPOSABLE database (it writes test prices and orders).
import { chromium } from 'playwright-core';
import pg from 'pg';
import { createHmac } from 'node:crypto';
const BASE = process.env.E2E_BASE || 'http://localhost:3000';
const chrome = process.env.CHROME_PATH;
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const browser = await chromium.launch({ executablePath: chrome, args: process.env.CHROME_ARGS ? JSON.parse(process.env.CHROME_ARGS) : [] });
const errors = [];
const page = async () => { const c = await browser.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.message)); p.on('dialog', (d) => d.accept()); return p; };
const go = async (p, u) => { await p.goto(BASE + u, { waitUntil: 'networkidle' }); };
const click = async (p, name) => { await p.getByRole('button', { name, exact: true }).first().click(); };
const has = async (p, text) => p.getByText(text).first().waitFor({ timeout: 10000 }).then(() => true, () => false);

const shop = await page(), admin = await page();
await go(shop, '/admin'); await shop.waitForURL(/login/).catch(() => {}); ok(/login/.test(shop.url()), 'anonymous is sent from /admin to login');
await go(shop, '/product/coral-jaal-suit'); ok(await has(shop, 'not yet open for online ordering'), 'unpriced product cannot be bought');

await go(admin, '/login?next=/admin'); await admin.fill('[name=email]', 'admin@test.local'); await admin.fill('[name=password]', 'test-admin-pass'); await click(admin, 'Sign in');
await admin.waitForURL((u) => u.pathname === '/admin'); ok(await has(admin, 'Last 7 days'), 'admin signs in and sees analytics');
await go(admin, '/admin/pricing');
const pid = (await db.query(`select id from products where slug='coral-jaal-suit'`)).rows[0].id;
await admin.fill(`[name=price_${pid}]`, '1500'); await admin.fill(`[name=sale_${pid}]`, '1200'); await admin.fill(`[name=stock_${pid}]`, '3'); await click(admin, 'Save all');
ok(await has(admin, 'Prices and stock saved.'), 'bulk price and stock save');
await go(admin, '/admin/offers'); await admin.fill('[name=name]', 'Test offer'); await admin.fill('[name=percent]', '50'); await admin.selectOption('[name=target]', `p:${pid}`); await click(admin, 'Create offer');
ok(await has(admin, 'Offer created.'), 'offer created');
await go(admin, '/admin/settings'); await admin.fill('[name=shipping_fee]', '100'); await admin.fill('[name=whatsapp]', '919999999999'); await click(admin, 'Save settings'); ok(await has(admin, 'Saved.'), 'settings saved');

await go(admin, '/admin/products/new'); await admin.fill('[name=name]', 'Test Bangle'); await admin.locator('label', { hasText: 'Bangles' }).locator('input').check();
await admin.setInputFiles('[name=photos]', 'public/brand/og.jpg'); await click(admin, 'Save product'); await admin.waitForURL(/products\/\d+$/);
await go(shop, '/shop?category=bangles'); ok(await has(shop, 'Test Bangle'), 'new product with photo appears in its category');
const img = (await db.query(`select url from product_images order by id desc limit 1`)).rows[0].url;
ok((await fetch(BASE + img)).headers.get('content-type') === 'image/webp', 'uploaded photo is served');

await go(shop, '/shop?q=coral&max=800&available=1'); ok(await has(shop, '1 piece'), 'search and price filter use the offer price');
await go(shop, '/product/coral-jaal-suit'); await click(shop, 'Add to Cart'); ok(await has(shop, 'Added to your bag.'), 'add to cart');
await go(shop, '/cart'); await click(shop, 'Increase quantity'); await go(shop, '/cart'); await shop.reload({ waitUntil: 'networkidle' });
ok(await has(shop, 'Bag (2)'), 'cart persists after refresh'); ok(await has(shop, '₹1,600'), 'total = 2 x 750 + 100 delivery');
await go(shop, '/checkout'); await click(shop, 'Place order');
ok(shop.url().endsWith('/checkout'), 'empty checkout form is blocked');
const fill = async (p) => { for (const [k, v] of Object.entries({ name: 'Test Buyer', phone: '9876543210', email: 'buyer@test.local', city: 'Delhi', pincode: '110001' })) await p.fill(`[name=${k}]`, v); await p.fill('[name=address]', '12 Test Street, Test Colony'); await p.selectOption('[name=state]', 'Delhi'); };
await fill(shop); await click(shop, 'Place order'); await shop.waitForURL(/\/order\//);
ok(await has(shop, 'Thank you for your order'), 'COD order confirmed');
const order = (await db.query('select * from orders order by id desc limit 1')).rows[0];
ok(order.total === 160000 && order.payment_status === 'pending', 'server total correct, payment not marked paid');
ok((await db.query('select stock from products where id=$1', [pid])).rows[0].stock === 1, 'stock reduced 3 -> 1');
ok(await has(shop, 'Bag (0)'), 'cart cleared after order');
await shop.evaluate((id) => localStorage.setItem('jiwas-cart', JSON.stringify([{ id, size: 'Unstitched', qty: 2 }])), pid);
await go(shop, '/cart'); ok(await has(shop, 'Only 1 left'), 'availability check blocks over-ordering');
await go(shop, '/track'); await shop.fill('[name=number]', `JW${order.id}`); await shop.fill('[name=phone]', '9876543210'); await click(shop, 'Find order'); await shop.waitForURL(/\/order\//); ok(true, 'order tracking');

await go(admin, `/admin/orders/${order.id}`); await admin.selectOption('[name=status]', 'cancelled'); await click(admin, 'Update order'); ok(await has(admin, 'Order updated.'), 'admin updates status');
ok((await db.query('select stock from products where id=$1', [pid])).rows[0].stock === 3, 'cancelling restores stock');

const user = await page();
await go(user, '/register'); await user.fill('[name=name]', 'Meera Test'); await user.fill('[name=email]', 'meera@test.local'); await user.fill('[name=phone]', '9876500000'); await user.fill('[name=password]', 'password-123'); await click(user, 'Register');
await user.waitForURL(/account/); ok(await has(user, 'Hello, Meera Test'), 'registration');
await go(user, '/admin'); await user.waitForURL(/login/).catch(() => {}); ok(!(await user.getByText('Order value').count()), 'customer cannot open admin');
await go(user, '/account'); await click(user, 'Log out'); await user.waitForURL(BASE + '/'); await go(user, '/account'); await user.waitForURL(/login/).catch(() => {}); ok(/login/.test(user.url()), 'logout');
await user.fill('[name=email]', 'meera@test.local'); await user.fill('[name=password]', 'wrong-password'); await click(user, 'Sign in'); ok(await has(user, 'incorrect'), 'wrong password rejected');
await user.fill('[name=password]', 'password-123'); await click(user, 'Sign in'); await user.waitForURL(/account/); ok(true, 'login');

await go(admin, '/admin/settings'); await admin.fill('[name=policy_returns]', 'Test returns text'); await click(admin, 'Save settings'); await has(admin, 'Saved.');
await go(shop, '/policies/returns'); ok(await has(shop, 'Test returns text'), 'policy page published');
await go(admin, '/admin/customers'); await admin.locator('summary', { hasText: 'meera@test.local' }).click(); await admin.fill('[name=password]', 'temp-pass-456'); await click(admin, 'Save'); ok(await has(admin, 'Share the temporary password'), 'admin resets customer password');
const again = await page(); await go(again, '/login'); await again.fill('[name=email]', 'meera@test.local'); await again.fill('[name=password]', 'temp-pass-456'); await click(again, 'Sign in'); await again.waitForURL(/account/); ok(true, 'temporary password works');
await go(shop, '/contact'); await shop.fill('main form [name=name]', 'Asha'); await shop.fill('main form [name=email]', 'asha@test.local'); await shop.fill('[name=body]', 'A test question'); await click(shop, 'Send message'); ok(await has(shop, 'Message received'), 'contact form');
await shop.fill('#nl', 'asha@test.local'); await click(shop, 'Subscribe'); ok(await has(shop, 'on the list'), 'newsletter');
ok((await fetch(BASE + '/api/razorpay/webhook', { method: 'POST', body: '{}', headers: { 'x-razorpay-signature': createHmac('sha256', 'guess').update('{}').digest('hex') } })).status === 401, 'forged payment webhook rejected');

for (const u of ['/', '/shop', '/product/barfili-1012-winter-suit-teal']) {
  await go(shop, u); ok(await shop.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `no sideways scroll on mobile: ${u}`);
  if (process.env.SHOTS) { await shop.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); }); await shop.waitForLoadState('networkidle'); await shop.screenshot({ path: `${process.env.SHOTS}/${u.replace(/\W+/g, '_')}.png`, fullPage: true }); }
}
ok(errors.length === 0, 'no browser errors ' + errors.slice(0, 3).join(' | '));
await browser.close(); await db.end();
console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
