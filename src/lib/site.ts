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
  // Shown in the footer. Optional settings: leave unset to hide.
  location: process.env.NEXT_PUBLIC_BUSINESS_LOCATION || "Ghana",
  social: {
    facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL ?? "",
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "",
    tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL ?? "",
  },
  about:
    "Quality everyday products at fair prices, delivered to your door anywhere in Ghana. Order in under a minute and we'll call you to confirm.",
  hero: {
    eyebrow: "Delivery available across Ghana",
    title: "Quality products, delivered to your door",
    text: "Add what you love to your cart, send your details, and we'll call you to confirm. No payment needed to order.",
  },
  steps: [
    { title: "Add to cart", text: "Pick your products and choose how many you want." },
    { title: "Send your details", text: "Your name, phone number and delivery location. That's all." },
    { title: "We call & deliver", text: "We call to confirm your order, then deliver to you." },
  ],
  faqs: [
    {
      q: "How do I place an order?",
      a: "Add products to your cart, tap “Proceed to order”, then enter your name, phone number and delivery location. It takes less than a minute.",
    },
    {
      q: "Do I pay on this website?",
      a: "No. You don't pay anything here. We call you to confirm your order, the delivery fee and how you'd like to pay.",
    },
    {
      q: "Where do you deliver?",
      a: "We deliver across Ghana. When we call, we'll confirm the delivery time and fee for your area.",
    },
    {
      q: "When will you contact me?",
      a: "We call every order as soon as possible after you place it. You can also message us on WhatsApp any time.",
    },
    {
      q: "Can I change or cancel my order?",
      a: "Yes. Tell us when we call, or send us a WhatsApp message with your order number.",
    },
  ],
} as const;

/** "233241234567" -> "024 123 4567" for display. */
export function localPhone(digits: string) {
  const m = digits.match(/^233(\d{2})(\d{3})(\d{4})$/);
  return m ? `0${m[1]} ${m[2]} ${m[3]}` : digits;
}

export function formatPrice(amount: number) {
  return `${site.currency} ${amount.toLocaleString("en-GH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

/** For Cloudinary image links (pasted by hand), ask for a resized version. Other URLs pass through. */
export function optimizedImage(url: string, width: number) {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
}
