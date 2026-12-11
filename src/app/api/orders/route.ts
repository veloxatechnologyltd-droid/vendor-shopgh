import { NextResponse } from "next/server";
import { getProduct } from "@/lib/products";
import {
  UTM_KEYS,
  newOrderId,
  normalizeGhanaPhone,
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
  const quantity = Math.min(Math.max(Math.trunc(Number(body.quantity)) || 1, 1), 20);

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "Please enter your full name.";
  if (!phone) errors.phone = "Enter a valid Ghana number, e.g. 024 123 4567.";
  if (location.length < 3) errors.location = "Please enter your delivery location.";

  const product = await getProduct(clean(body.productId, 100));
  if (!product || !product.active) errors.productId = "Please choose a product.";

  if (Object.keys(errors).length || !product || !phone) {
    return NextResponse.json({ error: "Please fix the highlighted fields.", errors }, { status: 400 });
  }

  const utmIn = (body.utm ?? {}) as Record<string, unknown>;
  const utm = Object.fromEntries(UTM_KEYS.map((k) => [k, clean(utmIn[k], 200)]));

  const orderId = newOrderId();
  const total = product.price * quantity;
  try {
    await saveOrder({
      id: orderId,
      name,
      phone,
      location,
      productId: product.id,
      productName: product.name,
      quantity,
      unitPrice: product.price,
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

  return NextResponse.json({ ok: true, orderId, total, productName: product.name });
}
