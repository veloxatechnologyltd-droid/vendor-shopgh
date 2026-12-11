// Business details shown on the page. Edit these to change copy site-wide.
export const site = {
  name: "Vendor Shop Ghana",
  tagline: "Quality products. Great prices.",
  heading: "Shop Our Products",
  subheading: "Discover great products at affordable prices.",
  currency: "GH₵",
  currencyCode: "GHS",
  // Digits only, international format, no "+" (e.g. 233241234567).
  whatsapp: process.env.NEXT_PUBLIC_OWNER_WHATSAPP ?? "",
  trust: [
    { icon: "truck", text: "Delivery across Ghana" },
    { icon: "phone", text: "We call to confirm" },
    { icon: "shield", text: "Quality guaranteed" },
  ],
} as const;

export function formatPrice(amount: number) {
  return `${site.currency} ${amount.toLocaleString("en-GH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

/** For Cloudinary images, ask for a resized WebP/AVIF version sized for the slot. Other URLs pass through. */
export function optimizedImage(url: string, width: number) {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
}
