import "server-only";
import { dbConfigured, sql } from "./db";

export const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
] as const;

export const ORDER_STATUSES = ["new", "called", "confirmed", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderItem = { productId: string; name: string; price: number; quantity: number };

export type NewOrder = {
  id: string;
  name: string;
  phone: string;
  location: string;
  items: OrderItem[];
  total: number;
  notes: string;
  utm: Record<string, string>;
  landingPage: string;
};

export type Order = Omit<NewOrder, "utm"> & {
  createdAt: Date;
  status: OrderStatus;
  adminNotes: string;
  utm: Record<(typeof UTM_KEYS)[number], string>;
};

// Used when DATABASE_URL isn't set (local development without a database).
// Kept on globalThis so route handlers and pages (separate bundles) share it.
const g = globalThis as typeof globalThis & { __vsgDemoOrders?: Order[] };
const demoOrders: Order[] = (g.__vsgDemoOrders ??= []);

/** "2 × Soundbar, 1 × Dumbbells" */
export function itemsSummary(items: OrderItem[]) {
  return items.map((i) => `${i.quantity} × ${i.name}`).join(", ");
}

export async function saveOrder(o: NewOrder) {
  const u = (k: (typeof UTM_KEYS)[number]) => o.utm[k] ?? "";
  if (!dbConfigured()) {
    demoOrders.unshift({
      ...o,
      createdAt: new Date(),
      status: "new",
      adminNotes: "",
      utm: Object.fromEntries(UTM_KEYS.map((k) => [k, u(k)])) as Order["utm"],
    });
    console.log("[orders] DATABASE_URL not set; order kept in memory:", o.id);
    return;
  }
  // The flat columns stay filled so exports and older tooling keep working.
  const single = o.items.length === 1 ? o.items[0] : null;
  const units = o.items.reduce((n, i) => n + i.quantity, 0);
  await sql()`
    INSERT INTO orders (id, name, phone, location, product_id, product_name, quantity,
      unit_price, total, items, notes, utm_source, utm_medium, utm_campaign, utm_content,
      utm_term, fbclid, landing_page)
    VALUES (${o.id}, ${o.name}, ${o.phone}, ${o.location}, ${single?.productId ?? null},
      ${itemsSummary(o.items)}, ${units}, ${single?.price ?? null}, ${o.total},
      ${JSON.stringify(o.items)}::jsonb, ${o.notes}, ${u("utm_source")},
      ${u("utm_medium")}, ${u("utm_campaign")}, ${u("utm_content")}, ${u("utm_term")},
      ${u("fbclid")}, ${o.landingPage})`;
}

type Row = {
  id: string;
  created_at: Date | string;
  name: string;
  phone: string;
  location: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: string | null;
  total: string;
  items: OrderItem[] | null;
  status: OrderStatus;
  notes: string;
  admin_notes: string;
  landing_page: string;
} & Record<(typeof UTM_KEYS)[number], string>;

const fromRow = (r: Row): Order => ({
  id: r.id,
  createdAt: new Date(r.created_at),
  name: r.name,
  phone: r.phone,
  location: r.location,
  // Orders placed before the cart existed have no items list: rebuild it from the flat columns.
  items: r.items?.length
    ? r.items.map((i) => ({ ...i, price: Number(i.price), quantity: Number(i.quantity) }))
    : [{ productId: r.product_id ?? "", name: r.product_name, price: Number(r.unit_price), quantity: r.quantity }],
  total: Number(r.total),
  status: r.status,
  notes: r.notes,
  adminNotes: r.admin_notes,
  landingPage: r.landing_page,
  utm: Object.fromEntries(UTM_KEYS.map((k) => [k, r[k]])) as Order["utm"],
});

/** Orders newest first, optionally filtered by status. */
export async function listOrders(status?: OrderStatus, limit = 200): Promise<Order[]> {
  if (!dbConfigured()) {
    return demoOrders.filter((o) => !status || o.status === status).slice(0, limit);
  }
  const rows = status
    ? await sql()`SELECT * FROM orders WHERE status = ${status} ORDER BY created_at DESC LIMIT ${limit}`
    : await sql()`SELECT * FROM orders ORDER BY created_at DESC LIMIT ${limit}`;
  return (rows as Row[]).map(fromRow);
}

export async function orderCounts(): Promise<Record<OrderStatus | "all", number>> {
  const counts = Object.fromEntries([...ORDER_STATUSES, "all"].map((s) => [s, 0])) as Record<
    OrderStatus | "all",
    number
  >;
  if (!dbConfigured()) {
    for (const o of demoOrders) counts[o.status]++;
    counts.all = demoOrders.length;
    return counts;
  }
  const rows = (await sql()`SELECT status, COUNT(*)::int AS n FROM orders GROUP BY status`) as {
    status: OrderStatus;
    n: number;
  }[];
  for (const r of rows) {
    counts[r.status] = r.n;
    counts.all += r.n;
  }
  return counts;
}

export async function updateOrder(id: string, status: OrderStatus, adminNotes: string) {
  if (!dbConfigured()) {
    const o = demoOrders.find((x) => x.id === id);
    if (o) Object.assign(o, { status, adminNotes });
    return;
  }
  await sql()`UPDATE orders SET status = ${status}, admin_notes = ${adminNotes} WHERE id = ${id}`;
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
