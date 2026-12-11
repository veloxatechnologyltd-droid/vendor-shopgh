import { NextResponse } from "next/server";
import { getActiveProducts } from "@/lib/products";
import {
  UTM_KEYS,
  newOrderId,
  normalizeGhanaPhone,
  type OrderItem,
  saveOrder,
} from "@/lib/orders";

// Best-effort per-instance rate limit (serverless instances don't share memory).
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 8;
}

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

const MAX_QTY = 20; // per product
const MAX_LINES = 20;

/** Cart lines from the request: { items: [{ productId, quantity }] }, or the older single-product shape. */
function requestedLines(body: Record<string, unknown>) {
  const raw = Array.isArray(body.items) ? body.items : [{ productId: body.productId, quantity: body.quantity }];
  const lines = new Map<string, number>();
  for (const entry of raw.slice(0, MAX_LINES)) {
    const e = (entry ?? {}) as Record<string, unknown>;
    const id = clean(e.productId, 100);
    const qty = Math.trunc(Number(e.quantity)) || 0;
    if (id && qty > 0) lines.set(id, Math.min((lines.get(id) ?? 0) + qty, MAX_QTY));
  }
  return lines;
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: real users never fill the hidden "website" field.
  if (clean(body.website, 200)) {
    return NextResponse.json({ ok: true, orderId: newOrderId() });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many orders from this device. Please call or WhatsApp us." },
      { status: 429 },
    );
  }

  const name = clean(body.name, 80);
  const location = clean(body.location, 200);
  const notes = clean(body.notes, 300);
  const phone = normalizeGhanaPhone(clean(body.phone, 30));

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "Please enter your full name.";
  if (!phone) errors.phone = "Enter a valid Ghana number, e.g. 024 123 4567.";
  if (location.length < 3) errors.location = "Please enter your delivery location.";

  // Prices always come from the database, never from the browser.
  const lines = requestedLines(body);
  const catalog = new Map((await getActiveProducts()).map((p) => [p.id, p]));
  const items: OrderItem[] = [];
  for (const [id, quantity] of lines) {
    const p = catalog.get(id);
    if (p) items.push({ productId: p.id, name: p.name, price: p.price, quantity });
  }
  if (!items.length) errors.items = "Your cart is empty. Add a product first.";
  else if (items.length < lines.size) errors.items = "Some items are no longer available. Please check your cart.";

  if (Object.keys(errors).length || !phone) {
    return NextResponse.json({ error: "Please fix the highlighted fields.", errors }, { status: 400 });
  }

  const utmIn = (body.utm ?? {}) as Record<string, unknown>;
  const utm = Object.fromEntries(UTM_KEYS.map((k) => [k, clean(utmIn[k], 200)]));

  const orderId = newOrderId();
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  try {
    await saveOrder({
      id: orderId,
      name,
      phone,
      location,
      items,
      total,
      notes,
      utm,
      landingPage: clean(body.landingPage, 300),
    });
  } catch (err) {
    console.error("[orders] failed to save", err);
    return NextResponse.json(
      { error: "We couldn't submit your order. Please try again or WhatsApp us." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    orderId,
    total,
    items: items.map(({ productId, name, price, quantity }) => ({ productId, name, price, quantity })),
  });
}
