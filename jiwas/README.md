# JIWA'S online boutique
Next.js 16, TypeScript, Tailwind, PostgreSQL (Supabase works). Sign-in, orders and uploaded photos all live in the database.

## Run it
Unzip the code and both photo zips into the same place; photos merge into `jiwas/public/products`.

1. Install Node 20+. Copy `.env.example` to `.env` and set `DATABASE_URL` and `SITE_URL`.
2. `npm install`
3. `npm run db:setup` (creates tables, imports 44 catalogue pieces)
4. `npm run create-admin -- you@example.com "a long password"`
5. `npm run dev`, then open http://localhost:3000 (admin at /admin)

## Before you launch (in /admin)
- **Price & stock:** nothing is for sale until both are set. Your catalogue listed neither.
- **Settings:** WhatsApp, email, Instagram, delivery fee and delivery information.
- **Products:** review names and descriptions (written from what is visible in the photos), and fabric details.
- **Jewellery, rings, bangles, necklaces, kurta sets:** empty until you add products.
- **Testimonials:** add only real ones. Best sellers and trending fill from real orders or your ticks.
- **Policies** (in Settings): write your privacy, terms, returns and shipping text. Razorpay asks for these.
- A customer forgot their password? Set a temporary one in Admin > Customers, after confirming it is really them.

## Deploy (Supabase + Netlify)
1. Create a Supabase project. Copy the *Transaction pooler* connection string and append `?uselibpqcompat=true&sslmode=require`
   (encrypted, without certificate verification).
2. Run steps 2-4 above once from your computer with that string.
3. With GitHub Desktop, add this folder as a repository and publish it as private.
4. In Netlify: Add new project > Import from Git. Add `DATABASE_URL` and `SITE_URL` environment variables and deploy.
5. Set `SITE_URL` to the address Netlify gives you (or your domain) and redeploy.

Netlify's free plan allows shops but pauses the site when monthly credits run out. Vercel's free plan does not allow commercial use.

## Razorpay (optional)
Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. In the Razorpay dashboard add a webhook to
`https://YOUR-DOMAIN/api/razorpay/webhook` for `payment.captured` and `order.paid`, and enable automatic capture.
Start with test keys and complete one test payment before going live: this path has not been run against Razorpay.

## Not included
Email/SMS notifications, self-service forgot-password email, automatic refunds, courier tracking numbers.

## Photos
Catalogue images are crops and light tone/sharpness edits of your photos; no AI redraw. Several pages of your PDF were
already studio renders: compare them with the real fabric before selling. "Manufacturer's look" (Barfili 1012) and the
Irham / Snapchat sheets are supplier artwork: confirm you may use them, or delete them in the admin.

### AI model shots
Attach one product photo to an image editor and use:
> Show an adult fashion model wearing a stitched suit made from exactly this fabric. Keep every print, motif, colour and
> border unchanged. Do not add embroidery or jewellery to the garment. Ivory studio backdrop, full length.

Check each result against the fabric, label it "AI styling illustration", and upload it in Admin > Products.

## Tests
`npm run test:e2e` writes test data, so use a throwaway database with admin `admin@test.local` / `test-admin-pass`,
run `npm run build && npm start`, and set `CHROME_PATH` to a Chrome executable.
