# Vendor Shop Ghana: order landing page

A mobile-first landing page for Facebook ad traffic. Customers pick a product, enter their name, phone and delivery location, and the owner follows up from the admin page.

- **`/`**: storefront and order form (product, quantity, live total, success screen with a WhatsApp button)
- **`/admin`**: password-protected
  - **Orders**: newest first, filter by status (New, Called, Confirmed, Delivered, Cancelled), Call and WhatsApp buttons, private notes, **CSV download**
  - **Products**: add, edit, hide, reorder and delete products and upload photos
- Each order records the UTM parameters and `fbclid` of the ad it came from
- Facebook Pixel fires `PageView`, `AddToCart` (when ORDER NOW is tapped) and `Lead` (when an order is submitted, with value in GHS)

Stack: Next.js 16 (App Router) + Tailwind v4 on Vercel, **Neon Postgres** (serverless driver over HTTP) as the database, and **Cloudinary** for product photos (uploaded straight from the browser).

## Local development

```bash
cp .env.example .env.local   # fill in what you have
npm install
npm run db:migrate           # creates the tables (safe to re-run)
npm run dev
```

If `DATABASE_URL` is empty, the app runs in **demo mode** with sample products and orders kept in memory.

## Setup

1. **Neon**: create a project (region: AWS Europe Central / Frankfurt, closest to Ghana). Copy the **pooled** connection string into `DATABASE_URL`, then run `npm run db:migrate`.
2. **Cloudinary**: create a free account. Copy the **Cloud name**, then go to Settings > Upload > Add upload preset > Signing mode **Unsigned**, and set `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` and `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`.
3. **Admin**: set `ADMIN_PASSWORD` and `SESSION_SECRET` (`openssl rand -base64 32`).
4. **WhatsApp and Pixel**: `NEXT_PUBLIC_OWNER_WHATSAPP` (e.g. `233241234567`) and `NEXT_PUBLIC_FB_PIXEL_ID`.

## Deploy (Vercel)

Add the env vars under Project > Settings > Environment Variables and deploy. `vercel.json` pins functions to `fra1` (Frankfurt) so they sit next to the database. Redeploy after changing any `NEXT_PUBLIC_` value.

For the ads, use the site URL plus URL parameters such as
`utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}`.

## Editing copy

Business name, tagline, headings and trust badges are set in `src/lib/site.ts`. Brand colours are in `src/app/globals.css`.
