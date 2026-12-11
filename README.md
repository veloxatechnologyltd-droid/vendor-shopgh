# Vendor Shop Ghana: order landing page

A mobile-first landing page for Facebook ad traffic. Customers pick a product, enter their name, phone and delivery location, and the order is written to a Google Sheet for the owner to follow up.

- **`/`**: storefront and order form (product, quantity, live total, success screen with a WhatsApp button)
- **`/admin`**: password-protected page to add, edit, hide, reorder and delete products and upload photos, with a link to the orders sheet
- Each order records the UTM parameters and `fbclid` of the ad it came from
- Facebook Pixel fires `PageView`, `AddToCart` (when ORDER NOW is tapped) and `Lead` (when an order is submitted, with value in GHS)

Stack: Next.js 16 (App Router) + Tailwind v4 on Vercel, with Google Sheets as the database and Cloudinary for product images (uploaded straight from the browser, so they never pass through Vercel).

## Local development

```bash
cp .env.example .env.local   # fill in what you have
npm install
npm run dev
```

If the Google Sheets variables are empty, the app runs in **demo mode**: it shows sample products and logs orders to the terminal.

## Google Sheet setup (one time)

1. Create a Google Sheet with two tabs named exactly **`Orders`** and **`Products`**.
2. In **Orders**, row 1, add these headers:
   `Date | Order ID | Name | Phone | Location | Product | Qty | Unit Price | Total | Status | Notes | utm_source | utm_medium | utm_campaign | utm_content | utm_term | fbclid | Landing page`
   New orders arrive with Status = `New`. The owner can change it to Called, Delivered, Cancelled and so on. A dropdown (Data > Data validation) on column J works well.
3. Leave **Products** empty. The admin page writes it (columns: `id | name | description | price | image_url | active`).
4. In Google Cloud Console, create a project, enable the **Google Sheets API**, create a **service account** and download a JSON key.
5. Share the sheet with the service account's email as an **Editor**.
6. Set `GOOGLE_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `GOOGLE_PRIVATE_KEY` (from the JSON).

## Cloudinary setup (product photos)

1. Create a free account at cloudinary.com and copy the **Cloud name** from the dashboard.
2. Go to Settings > Upload > **Add upload preset**, set Signing mode to **Unsigned**, and save. Restricting it to images, with a max file size of about 10 MB, is a good idea.
3. Set `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` and `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`.

Photos are resized in the browser, uploaded straight to Cloudinary, and only the resulting link is saved in the Products sheet. The storefront asks Cloudinary for small WebP/AVIF versions automatically.

## Deploy (Vercel)

1. Import the repo into Vercel.
2. Add the env vars from `.env.example`.
3. Use the deployed URL (or a custom domain) as the destination URL of the Facebook ads. Add UTM tags in the ad's URL parameters, for example
   `utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}`.

## Editing copy

Business name, tagline, headings and trust badges are set in `src/lib/site.ts`. Brand colours are in `src/app/globals.css` (`--color-brand`, and so on).
