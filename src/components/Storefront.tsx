"use client";

import { useEffect, useRef, useState } from "react";
import { formatPrice, optimizedImage, site } from "@/lib/site";
import { track } from "@/lib/pixel";
import {
  BagIcon,
  CheckIcon,
  MinusIcon,
  PhoneIcon,
  PlusIcon,
  ShieldIcon,
  TruckIcon,
  WhatsAppIcon,
} from "./Icons";

export type PublicProduct = {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
};

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
const TRUST_ICONS = { truck: TruckIcon, phone: PhoneIcon, shield: ShieldIcon };

function whatsappLink(message: string) {
  if (!site.whatsapp) return null;
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}

type Success = { orderId: string; name: string; phone: string; productName: string; total: number; quantity: number };

export default function Storefront({ products }: { products: PublicProduct[] }) {
  const [selectedId, setSelectedId] = useState(products[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [form, setForm] = useState({ name: "", phone: "", location: "", notes: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<Success | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const formRef = useRef<HTMLElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const selected = products.find((p) => p.id === selectedId);
  const total = (selected?.price ?? 0) * quantity;

  // First-touch attribution: keep the ad's UTM params for the whole visit.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const stored = sessionStorage.getItem("vsg_utm");
    const fresh = Object.fromEntries(UTM_KEYS.filter((k) => params.get(k)).map((k) => [k, params.get(k)!]));
    if (!stored && Object.keys(fresh).length) {
      sessionStorage.setItem("vsg_utm", JSON.stringify(fresh));
      sessionStorage.setItem("vsg_landing", window.location.href);
    }
  }, []);

  // Hide the sticky bar once the form is on screen.
  useEffect(() => {
    const el = formRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setFormVisible(e.isIntersecting), { threshold: 0.15 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  function goToForm(productId?: string) {
    if (productId) {
      setSelectedId(productId);
      const p = products.find((x) => x.id === productId);
      if (p) track("AddToCart", { content_ids: [p.id], content_name: p.name, value: p.price, currency: site.currencyCode });
    }
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 500);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrors({});
    setFormError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          productId: selectedId,
          quantity,
          utm: JSON.parse(sessionStorage.getItem("vsg_utm") ?? "{}"),
          landingPage: sessionStorage.getItem("vsg_landing") ?? window.location.href,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.errors ?? {});
        setFormError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      track(
        "Lead",
        { content_ids: [selectedId], content_name: data.productName, value: data.total, currency: site.currencyCode },
        data.orderId,
      );
      setSuccess({
        orderId: data.orderId,
        name: form.name.trim().split(" ")[0],
        phone: form.phone,
        productName: data.productName,
        total: data.total,
        quantity,
      });
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setFormError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const headerWa = whatsappLink(`Hello ${site.name}, I'd like to make an enquiry.`);

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-white sm:my-6 sm:min-h-0 sm:overflow-hidden sm:rounded-3xl sm:shadow-xl sm:ring-1 sm:ring-black/5">
      {/* Header */}
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-brand px-4 py-3 text-white shadow-md sm:rounded-t-3xl">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-brand">
          <BagIcon className="size-6" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-extrabold uppercase leading-tight tracking-wide">{site.name}</p>
          <p className="truncate text-sm text-white/90">{site.tagline}</p>
        </div>
        {headerWa && (
          <a
            href={headerWa}
            target="_blank"
            rel="noopener"
            aria-label="Chat with us on WhatsApp"
            className="grid size-10 place-items-center rounded-full bg-white/15 transition active:scale-95 hover:bg-white/25"
          >
            <WhatsAppIcon className="size-6" />
          </a>
        )}
      </header>

      <main className="pb-28">
        {/* Intro */}
        <section className="px-4 pt-5">
          <h1 className="text-[1.75rem] font-extrabold leading-tight text-ink">{site.heading}</h1>
          <p className="mt-1 text-[15px] text-muted">{site.subheading}</p>
        </section>

        {/* Products */}
        <section aria-label="Products" className="grid grid-cols-2 gap-3 px-4 pt-4">
          {products.map((p) => (
            <article key={p.id} className="flex flex-col">
              <div className="relative aspect-square overflow-hidden rounded-2xl border border-line bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.imageUrl ? optimizedImage(p.imageUrl, 400) : "https://placehold.co/600x600/png?text=No+image"}
                  alt={p.name}
                  loading="lazy"
                  className="size-full object-contain p-2"
                />
              </div>
              <h2 className="mt-2 line-clamp-2 text-base font-bold leading-snug text-ink">{p.name}</h2>
              {p.description && <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted">{p.description}</p>}
              <div className="mt-auto pt-1">
                <p className="text-xl font-extrabold text-brand">{formatPrice(p.price)}</p>
                <button
                  type="button"
                  onClick={() => goToForm(p.id)}
                  className="mt-2 w-full rounded-xl bg-brand py-2.5 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition active:scale-[0.98] hover:bg-brand-dark"
                >
                  Order now
                </button>
              </div>
            </article>
          ))}
          {products.length === 0 && (
            <p className="col-span-2 rounded-2xl bg-cream p-6 text-center text-muted">New products coming soon. Check back shortly!</p>
          )}
        </section>

        {/* Trust strip */}
        <section className="mx-4 mt-5 rounded-2xl bg-cream px-3 py-3">
          <ul className="grid grid-cols-3 gap-2 text-center">
            {site.trust.map((t) => {
              const Icon = TRUST_ICONS[t.icon];
              return (
                <li key={t.text} className="flex flex-col items-center gap-1">
                  <span className="grid size-9 place-items-center rounded-full bg-white text-brand">
                    <Icon className="size-5" />
                  </span>
                  <span className="text-xs font-semibold leading-tight text-ink">{t.text}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Order form */}
        <section ref={formRef} id="order" className="mt-6 scroll-mt-20 border-t border-line bg-cream px-4 pb-8 pt-6">
          {success ? (
            <SuccessPanel success={success} onReset={() => { setSuccess(null); setQuantity(1); setForm((f) => ({ ...f, notes: "" })); }} />
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              <div>
                <h2 className="text-2xl font-extrabold text-ink">Place Your Order</h2>
                <p className="mt-1 text-sm text-muted">Fill in your details and we&apos;ll call you to confirm delivery.</p>
              </div>

              {/* Product choice */}
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-ink">Product</legend>
                <div className="space-y-2">
                  {products.map((p) => {
                    const active = p.id === selectedId;
                    return (
                      <label
                        key={p.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-white p-2 pr-3 transition ${active ? "border-brand shadow-sm" : "border-line"}`}
                      >
                        <input type="radio" name="product" value={p.id} checked={active} onChange={() => setSelectedId(p.id)} className="sr-only" />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.imageUrl ? optimizedImage(p.imageUrl, 96) : "https://placehold.co/120x120/png"} alt="" className="size-12 shrink-0 rounded-lg object-contain" />
                        <span className="min-w-0 flex-1 truncate font-semibold text-ink">{p.name}</span>
                        <span className="font-bold text-brand">{formatPrice(p.price)}</span>
                        <span className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${active ? "border-brand bg-brand text-white" : "border-line"}`}>
                          {active && <CheckIcon className="size-3" />}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {errors.productId && <p className="mt-1 text-sm text-red-600">{errors.productId}</p>}
              </fieldset>

              {/* Quantity */}
              <div className="flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-2.5">
                <span className="font-semibold text-ink">Quantity</span>
                <div className="flex items-center gap-3">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid size-9 place-items-center rounded-full bg-cream text-ink active:scale-95 disabled:opacity-40" disabled={quantity <= 1}>
                    <MinusIcon className="size-4" />
                  </button>
                  <span className="w-6 text-center text-lg font-bold tabular-nums" aria-live="polite">{quantity}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((q) => Math.min(20, q + 1))} className="grid size-9 place-items-center rounded-full bg-cream text-ink active:scale-95">
                    <PlusIcon className="size-4" />
                  </button>
                </div>
              </div>

              <Field label="Full name" error={errors.name}>
                <input ref={nameRef} name="name" autoComplete="name" placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls(errors.name)} required />
              </Field>
              <Field label="Phone number" error={errors.phone}>
                <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="Phone number (e.g. 024 123 4567)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls(errors.phone)} required />
              </Field>
              <Field label="Delivery location" error={errors.location}>
                <input name="location" autoComplete="street-address" placeholder="Delivery location (town, area, landmark)" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={inputCls(errors.location)} required />
              </Field>
              <Field label="Note (optional)">
                <textarea name="notes" rows={2} placeholder="Anything we should know? (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={`${inputCls()} resize-none`} />
              </Field>

              {/* Honeypot */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />

              {selected && (
                <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 ring-1 ring-line">
                  <span className="text-sm text-muted">
                    Total ({quantity} × {formatPrice(selected.price)})
                  </span>
                  <span className="text-xl font-extrabold text-ink">{formatPrice(total)}</span>
                </div>
              )}

              {formError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

              <button
                type="submit"
                disabled={submitting || products.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-4 text-lg font-extrabold uppercase tracking-wide text-white shadow-lg shadow-brand/30 transition active:scale-[0.99] hover:bg-brand-dark disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Sending…
                  </>
                ) : (
                  "Submit order"
                )}
              </button>
              <p className="text-center text-xs text-muted">No payment needed now. We&apos;ll call you to confirm.</p>
            </form>
          )}
        </section>
      </main>

      {/* Sticky mobile CTA */}
      {!formVisible && !success && products.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-line bg-white/95 px-4 py-3 backdrop-blur">
          <button type="button" onClick={() => goToForm()} className="w-full rounded-2xl bg-brand py-3.5 text-base font-extrabold uppercase tracking-wide text-white shadow-lg shadow-brand/30 active:scale-[0.99]">
            Order now
          </button>
        </div>
      )}
    </div>
  );
}

function inputCls(error?: string) {
  return `w-full rounded-2xl border-2 bg-white px-4 py-3.5 text-base text-ink placeholder:text-muted/80 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15 ${error ? "border-red-400" : "border-line"}`;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      {children}
      {error && <span className="mt-1 block text-sm text-red-600">{error}</span>}
    </label>
  );
}

function SuccessPanel({ success, onReset }: { success: Success; onReset: () => void }) {
  const wa = whatsappLink(
    `Hello ${site.name}, I just placed order ${success.orderId}: ${success.quantity} × ${success.productName} (${formatPrice(success.total)}).`,
  );
  return (
    <div className="py-4 text-center" role="status">
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-brand text-white shadow-lg shadow-brand/30">
        <CheckIcon className="size-8" />
      </div>
      <h2 className="mt-4 text-2xl font-extrabold text-ink">Thank you{success.name ? `, ${success.name}` : ""}!</h2>
      <p className="mt-2 text-muted">
        Your order has been received. We&apos;ll call you on <span className="font-semibold text-ink">{success.phone}</span> shortly to confirm delivery.
      </p>
      <div className="mx-auto mt-4 max-w-xs rounded-2xl bg-white p-4 text-left text-sm ring-1 ring-line">
        <div className="flex justify-between"><span className="text-muted">Order</span><span className="font-semibold">{success.orderId}</span></div>
        <div className="mt-1 flex justify-between gap-3"><span className="text-muted">Item</span><span className="text-right font-semibold">{success.quantity} × {success.productName}</span></div>
        <div className="mt-1 flex justify-between"><span className="text-muted">Total</span><span className="font-bold text-brand">{formatPrice(success.total)}</span></div>
      </div>
      {wa && (
        <a href={wa} target="_blank" rel="noopener" className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3.5 font-bold text-white shadow-md active:scale-[0.99]">
          <WhatsAppIcon className="size-6" /> Chat with us on WhatsApp
        </a>
      )}
      <button type="button" onClick={onReset} className="mt-3 w-full rounded-2xl border-2 border-line bg-white py-3 font-semibold text-ink">
        Place another order
      </button>
    </div>
  );
}
