import "server-only";
import { appendRows, sheetsConfigured } from "./sheets";

export type Order = {
  id: string;
  createdAt: Date;
  name: string;
  phone: string;
  location: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
  notes: string;
  utm: Record<string, string>;
  landingPage: string;
};

export const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
] as const;

// "Orders" tab columns (header row is created by the setup instructions):
// Date | Order ID | Name | Phone | Location | Product | Qty | Unit Price | Total |
// Status | Notes | utm_source | utm_medium | utm_campaign | utm_content | utm_term | fbclid | Landing page
export async function saveOrder(o: Order) {
  const date = o.createdAt.toLocaleString("en-GB", { timeZone: "Africa/Accra" });
  const row = [
    date,
    o.id,
    o.name,
    o.phone,
    o.location,
    o.productName,
    o.quantity,
    o.unitPrice,
    o.total,
    "New",
    o.notes,
    ...UTM_KEYS.map((k) => o.utm[k] ?? ""),
    o.landingPage,
  ];
  if (!sheetsConfigured()) {
    console.log("[orders] Google Sheets not configured; order:", row);
    return;
  }
  await appendRows("Orders!A:R", [row]);
}

/**
 * Accepts Ghana numbers like 0241234567, 024 123 4567, +233241234567, 233241234567.
 * Returns +233XXXXXXXXX or null.
 */
export function normalizeGhanaPhone(input: string): string | null {
  const digits = input.replace(/[^\d]/g, "");
  let local: string | null = null;
  if (/^0\d{9}$/.test(digits)) local = digits.slice(1);
  else if (/^233\d{9}$/.test(digits)) local = digits.slice(3);
  else if (/^\d{9}$/.test(digits)) local = digits;
  if (!local || !/^[2-5]/.test(local)) return null;
  return `+233${local}`;
}

export function newOrderId() {
  const t = Date.now().toString(36).toUpperCase().slice(-5);
  const r = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `VSG-${t}${r}`;
}
