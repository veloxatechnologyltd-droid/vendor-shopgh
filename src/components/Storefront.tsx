"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { formatPrice, optimizedImage, site } from "@/lib/site";
import { track } from "@/lib/pixel";
import {
  CartIcon,
  CheckIcon,
  CloseIcon,
  MenuIcon,
  MinusIcon,
  PhoneIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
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
const MAX_QTY = 20;
const PLACEHOLDER = "https://placehold.co/600x600/png?text=No+image";

function whatsappLink(message: string) {
  if (!site.whatsapp) return null;
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}

// ---- Cart: { productId: quantity }, kept in localStorage so a refresh doesn't empty it ----
type Cart = Record<string, number>;
const CART_KEY = "vsg_cart";
const cartListeners = new Set<() => void>();

function subscribeCart(fn: () => void) {
  cartListeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    cartListeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}
function readCartRaw() {
  try {
    return localStorage.getItem(CART_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}
function writeCart(cart: Cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    /* private mode: cart still works until the page closes */
  }
  cartListeners.forEach((fn) => fn());
}
function parseCart(raw: string): Cart {
  try {
    const v = JSON.parse(raw);
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

type Line = PublicProduct & { quantity: number };
type Success = { orderId: string; name: string; phone: string; items: { name: string; quantity: number }[]; total: number };

const NAV = [
  { href: "#products", label: "Shop" },
  { href: "#how", label: "How it works" },
  { href: "#faq", label: "FAQ" },
  { href: "#contact", label: "Contact" },
];

type StorefrontProps = { products: PublicProduct[]; hero?: React.ReactNode; footer?: React.ReactNode; children?: React.ReactNode };

export default function Storefront({ products, hero, footer, children }: StorefrontProps) {
  const cartRaw = useSyncExternalStore(subscribeCart, readCartRaw, () => "{}");
  const cart = useMemo(() => parseCart(cartRaw), [cartRaw]);
  // Only products that still exist and are on sale count.
  const lines: Line[] = products.filter((p) => cart[p.id] > 0).map((p) => ({ ...p, quantity: Math.min(cart[p.id], MAX_QTY) }));
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  const [open, setOpen] = useState(false);
  const [success, setSuccess] = useState<Success | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [viewing, setViewing] = useState<PublicProduct | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toastSeq = useRef(0);

  const q = query.trim().toLowerCase();
  const shown = q ? products.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(q)) : products;

  function setQty(id: string, qty: number) {
    const next = { ...cart };
    if (qty <= 0) delete next[id];
    else next[id] = Math.min(qty, MAX_QTY);
    writeCart(next);
  }

  function add(p: PublicProduct) {
    if ((cart[p.id] ?? 0) >= MAX_QTY) return;
    setQty(p.id, (cart[p.id] ?? 0) + 1);
    track("AddToCart", { content_ids: [p.id], content_name: p.name, value: p.price, currency: site.currencyCode });
    clearTimeout(toastTimer.current);
    setToast({ id: ++toastSeq.current, text: `${p.name} added to cart` });
    toastTimer.current = setTimeout(() => setToast(null), 1800);
  }

  function openCheckout() {
    setMenuOpen(false);
    setViewing(null);
    if (!count) {
      document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setSuccess(null);
    setOpen(true);
    track("InitiateCheckout", { content_ids: lines.map((l) => l.id), num_items: count, value: total, currency: site.currencyCode });
  }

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

  const headerWa = whatsappLink(`Hello ${site.name}, I'd like to make an enquiry.`);

  return (
    <div className={`min-h-dvh bg-white ${count ? "pb-24" : ""}`}>
      {/* Announcement bar */}
      <div className="bg-navy px-4 py-2 text-center text-xs font-semibold text-white/90">
        <TruckIcon className="mr-1.5 inline size-4 -translate-y-px text-brand" />
        Delivery across Ghana<span className="hidden sm:inline"> · Order in 1 minute</span> · No payment online
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 bg-brand text-white shadow-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <a href="#top" className="flex min-w-0 flex-1 items-center gap-3 md:flex-none">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white shadow-sm">
              <Image src="/logo.png" alt="" width={44} height={44} priority className="size-[92%]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-base font-extrabold uppercase leading-tight sm:text-lg sm:tracking-wide">{site.name}</span>
              <span className="block truncate text-xs text-white/90 sm:text-sm">{site.tagline}</span>
            </span>
          </a>

          <nav aria-label="Main" className="ml-auto hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="rounded-full px-3 py-2 text-sm font-semibold text-white/90 transition hover:bg-white/15 hover:text-white">
                {n.label}
              </a>
            ))}
          </nav>

          {headerWa && (
            <a
              href={headerWa}
              target="_blank"
              rel="noopener"
              aria-label="Chat with us on WhatsApp"
              className="hidden size-10 shrink-0 place-items-center rounded-full bg-white/15 transition active:scale-95 hover:bg-white/25 sm:grid"
            >
              <WhatsAppIcon className="size-6" />
            </a>
          )}
          <button
            type="button"
            onClick={openCheckout}
            aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
            className="relative grid size-10 shrink-0 place-items-center rounded-full bg-white/15 transition active:scale-95 hover:bg-white/25"
          >
            <CartIcon className="size-6" />
            {count > 0 && (
              <span key={count} className="absolute -right-1 -top-1 grid min-w-5 animate-pop place-items-center rounded-full bg-white px-1 text-xs font-extrabold text-brand">
                {count}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 transition active:scale-95 md:hidden"
          >
            {menuOpen ? <CloseIcon className="size-6" /> : <MenuIcon className="size-6" />}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <nav aria-label="Mobile" className="animate-fade-in border-t border-white/20 bg-brand-dark md:hidden">
            <ul className="mx-auto max-w-6xl px-2 py-2">
              {NAV.map((n) => (
                <li key={n.href}>
                  <a href={n.href} onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-3 font-semibold hover:bg-white/10">
                    {n.label}
                  </a>
                </li>
              ))}
              {headerWa && (
                <li>
                  <a href={headerWa} target="_blank" rel="noopener" className="flex items-center gap-2 rounded-xl px-3 py-3 font-semibold hover:bg-white/10">
                    <WhatsAppIcon className="size-5" /> Chat on WhatsApp
                  </a>
                </li>
              )}
            </ul>
          </nav>
        )}
      </header>

      <main id="top" className="mx-auto max-w-6xl">
        {hero}

        {/* Products */}
        <section id="products" aria-labelledby="products-title" className="scroll-mt-20 px-4 pt-10 md:pt-14">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 id="products-title" className="text-[1.75rem] font-extrabold leading-tight text-ink md:text-3xl">
                {site.heading}
              </h2>
              <p className="mt-1 text-[15px] text-muted">{site.subheading}</p>
            </div>
            {products.length > 6 && (
              <label className="relative block md:w-72">
                <span className="sr-only">Search products</span>
                <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search products"
                  className="w-full rounded-2xl border-2 border-line bg-white py-3 pl-11 pr-4 text-base outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15"
                />
              </label>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
            {shown.map((p) => {
              const qty = cart[p.id] ?? 0;
              return (
                <article key={p.id} className="group flex flex-col rounded-3xl border border-line bg-white p-2 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg md:p-3">
                  <button
                    type="button"
                    onClick={() => setViewing(p)}
                    aria-label={`View ${p.name}`}
                    className="relative aspect-square overflow-hidden rounded-2xl bg-cream/60"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.imageUrl ? optimizedImage(p.imageUrl, 500) : PLACEHOLDER}
                      alt={p.name}
                      loading="lazy"
                      className="size-full object-contain p-2 transition duration-300 group-hover:scale-105"
                    />
                    {qty > 0 && (
                      <span className="absolute left-2 top-2 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white shadow">
                        {qty} in cart
                      </span>
                    )}
                  </button>
                  <div className="flex flex-1 flex-col px-1 pt-2">
                    <h3 className="line-clamp-2 text-base font-bold leading-snug text-ink">
                      <button type="button" onClick={() => setViewing(p)} className="text-left hover:text-brand">
                        {p.name}
                      </button>
                    </h3>
                    {p.description && <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted">{p.description}</p>}
                    <div className="mt-auto pt-1">
                      <p className="text-xl font-extrabold text-brand">{formatPrice(p.price)}</p>
                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => add(p)}
                          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand py-2.5 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition active:scale-[0.98] hover:bg-brand-dark"
                        >
                          <PlusIcon className="size-4" /> Add to cart
                        </button>
                      ) : (
                        <Stepper className="mt-2" value={qty} label={p.name} onChange={(n) => (n > qty ? add(p) : setQty(p.id, n))} />
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {products.length === 0 && (
            <p className="mt-5 rounded-3xl bg-cream p-8 text-center text-muted">New products coming soon. Check back shortly!</p>
          )}
          {products.length > 0 && shown.length === 0 && (
            <p className="mt-5 rounded-3xl bg-cream p-8 text-center text-muted">
              No products match &ldquo;{query}&rdquo;.{" "}
              <button type="button" onClick={() => setQuery("")} className="font-semibold text-brand underline">
                Show all
              </button>
            </p>
          )}
        </section>

        {children}
      </main>

      {footer}

      {/* "Added to cart" toast */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className={`fixed inset-x-0 z-40 mx-auto flex w-fit max-w-[90vw] animate-fade-up items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-xl ${count ? "bottom-24" : "bottom-6"}`}
        >
          <CheckIcon className="size-4 shrink-0 text-brand" /> <span className="truncate">{toast.text}</span>
        </div>
      )}

      {/* Cart bar: appears once something is in the cart */}
      {count > 0 && !open && (
        <div className="fixed inset-x-0 bottom-0 z-40 animate-fade-up border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:border-0 md:bg-transparent md:pb-5 md:backdrop-blur-none">
          <button
            type="button"
            onClick={openCheckout}
            className="mx-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-brand py-3 pl-4 pr-5 text-white shadow-lg shadow-brand/30 active:scale-[0.99] md:shadow-2xl"
          >
            <span className="relative">
              <CartIcon className="size-6" />
              <span className="absolute -right-2 -top-2 grid min-w-5 place-items-center rounded-full bg-white px-1 text-xs font-extrabold text-brand">
                {count}
              </span>
            </span>
            <span className="ml-1 whitespace-nowrap text-left text-xs font-semibold leading-tight text-white/90">
              {count} item{count === 1 ? "" : "s"}
              <span className="block text-base font-extrabold text-white">{formatPrice(total)}</span>
            </span>
            <span className="ml-auto whitespace-nowrap text-sm font-extrabold uppercase tracking-wide">Proceed to order →</span>
          </button>
        </div>
      )}

      {viewing && (
        <QuickView
          product={viewing}
          qty={cart[viewing.id] ?? 0}
          onAdd={() => add(viewing)}
          onQty={(n) => setQty(viewing.id, n)}
          onCheckout={openCheckout}
          onClose={() => setViewing(null)}
        />
      )}

      {open && (
        <CheckoutSheet
          lines={lines}
          total={total}
          success={success}
          onQty={setQty}
          onClose={() => {
            setOpen(false);
            setSuccess(null);
          }}
          onSuccess={(s) => {
            setSuccess(s);
            writeCart({});
          }}
        />
      )}
    </div>
  );
}

/** Shared modal shell: bottom sheet on phones, centred card on larger screens. */
function Modal({ labelledBy, onClose, children }: { labelledBy: string; onClose: () => void; children: React.ReactNode }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  // On open only: lock page scroll behind the modal, focus it, close on Escape.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 animate-fade-in bg-black/50 backdrop-blur-[2px]" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        data-modal-panel
        className="relative flex max-h-[92dvh] w-full max-w-md animate-sheet-up flex-col overflow-hidden rounded-t-3xl bg-cream shadow-2xl outline-none sm:max-h-[88dvh] sm:animate-fade-up sm:rounded-3xl"
      >
        {children}
      </div>
    </div>
  );
}

function ModalHeader({ id, title, onClose }: { id: string; title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between border-b border-line bg-white px-4 py-3">
      <h2 id={id} className="truncate text-xl font-extrabold text-ink">
        {title}
      </h2>
      <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full bg-cream text-ink active:scale-95">
        <CloseIcon className="size-5" />
      </button>
    </div>
  );
}

type QuickViewProps = {
  product: PublicProduct;
  qty: number;
  onAdd: () => void;
  onQty: (n: number) => void;
  onCheckout: () => void;
  onClose: () => void;
};

function QuickView({ product: p, qty, onAdd, onQty, onCheckout, onClose }: QuickViewProps) {
  return (
    <Modal labelledBy="quickview-title" onClose={onClose}>
      <ModalHeader id="quickview-title" title={p.name} onClose={onClose} />
      <div className="overflow-y-auto">
        <div className="bg-white p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.imageUrl ? optimizedImage(p.imageUrl, 900) : PLACEHOLDER} alt={p.name} className="mx-auto aspect-square w-full max-w-sm rounded-2xl object-contain" />
        </div>
        <div className="space-y-3 p-4">
          <p className="text-2xl font-extrabold text-brand">{formatPrice(p.price)}</p>
          {p.description && <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink/80">{p.description}</p>}
          <ul className="space-y-1.5 text-sm text-muted">
            <li className="flex items-center gap-2"><TruckIcon className="size-4 text-brand" /> Delivery across Ghana</li>
            <li className="flex items-center gap-2"><PhoneIcon className="size-4 text-brand" /> We call to confirm before delivery</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        {qty === 0 ? (
          <button type="button" onClick={onAdd} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-4 text-lg font-extrabold uppercase tracking-wide text-white shadow-lg shadow-brand/30 active:scale-[0.99]">
            <PlusIcon className="size-5" /> Add to cart
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <Stepper className="w-36 shrink-0" value={qty} label={p.name} onChange={(n) => (n > qty ? onAdd() : onQty(n))} />
            <button type="button" onClick={onCheckout} className="flex-1 rounded-2xl bg-brand py-3.5 font-extrabold uppercase tracking-wide text-white shadow-lg shadow-brand/30 active:scale-[0.99]">
              Proceed to order
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}

function Stepper({ value, label, onChange, className = "" }: { value: number; label: string; onChange: (n: number) => void; className?: string }) {
  return (
    <div className={`flex items-center justify-between rounded-xl border-2 border-brand bg-white p-1 ${className}`}>
      <button
        type="button"
        aria-label={`Remove one ${label}`}
        onClick={() => onChange(value - 1)}
        className="grid size-8 place-items-center rounded-lg bg-cream text-ink active:scale-95"
      >
        {value === 1 ? <TrashIcon className="size-4" /> : <MinusIcon className="size-4" />}
      </button>
      <span className="text-base font-extrabold tabular-nums text-ink" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label={`Add one more ${label}`}
        onClick={() => onChange(value + 1)}
        disabled={value >= MAX_QTY}
        className="grid size-8 place-items-center rounded-lg bg-brand text-white active:scale-95 disabled:opacity-40"
      >
        <PlusIcon className="size-4" />
      </button>
    </div>
  );
}

type SheetProps = {
  lines: Line[];
  total: number;
  success: Success | null;
  onQty: (id: string, qty: number) => void;
  onClose: () => void;
  onSuccess: (s: Success) => void;
};

function CheckoutSheet({ lines, total, success, onQty, onClose, onSuccess }: SheetProps) {
  const [form, setForm] = useState({ name: "", phone: "", location: "", notes: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || !lines.length) return;
    setSubmitting(true);
    setErrors({});
    setFormError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          items: lines.map((l) => ({ productId: l.id, quantity: l.quantity })),
          utm: JSON.parse(sessionStorage.getItem("vsg_utm") ?? "{}"),
          landingPage: sessionStorage.getItem("vsg_landing") ?? window.location.href,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.errors ?? {});
        setFormError(data.errors?.items ?? data.error ?? "Something went wrong. Please try again.");
        return;
      }
      track(
        "Lead",
        { content_ids: lines.map((l) => l.id), num_items: lines.length, value: data.total, currency: site.currencyCode },
        data.orderId,
      );
      onSuccess({
        orderId: data.orderId,
        name: form.name.trim().split(" ")[0],
        phone: form.phone,
        items: data.items ?? lines,
        total: data.total,
      });
    } catch {
      setFormError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal labelledBy="checkout-title" onClose={onClose}>
        <ModalHeader id="checkout-title" title={success ? "Order received" : "Place Your Order"} onClose={onClose} />

        {success ? (
          <div className="overflow-y-auto px-4 pb-6">
            <SuccessPanel success={success} onDone={onClose} />
          </div>
        ) : lines.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-muted">Your cart is empty.</p>
            <button type="button" onClick={onClose} className="mt-4 w-full rounded-2xl bg-brand py-3.5 font-bold text-white">
              Continue shopping
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {/* Cart */}
              <ul className="space-y-2">
                {lines.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 rounded-2xl bg-white p-2 ring-1 ring-line">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={l.imageUrl ? optimizedImage(l.imageUrl, 96) : PLACEHOLDER} alt="" className="size-14 shrink-0 rounded-xl object-contain" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">{l.name}</p>
                      <p className="text-sm font-bold text-brand">{formatPrice(l.price * l.quantity)}</p>
                    </div>
                    <Stepper className="w-28 shrink-0" value={l.quantity} label={l.name} onChange={(n) => onQty(l.id, n)} />
                  </li>
                ))}
              </ul>
              <button type="button" onClick={onClose} className="text-sm font-semibold text-brand underline underline-offset-2">
                + Add more products
              </button>

              <div className="space-y-3">
                <p className="text-sm text-muted">Fill in your details and we&apos;ll call you to confirm delivery.</p>
                <Field label="Full name" error={errors.name}>
                  <input name="name" autoComplete="name" placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls(errors.name)} required />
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
              </div>
            </div>

            {/* Footer: total + submit always visible */}
            <div className="border-t border-line bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
              {formError && <p role="alert" className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm text-muted">Total</span>
                <span className="text-xl font-extrabold text-ink">{formatPrice(total)}</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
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
              <p className="mt-2 text-center text-xs text-muted">No payment needed now. We&apos;ll call you to confirm.</p>
            </div>
          </form>
        )}
    </Modal>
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

function SuccessPanel({ success, onDone }: { success: Success; onDone: () => void }) {
  const summary = success.items.map((i) => `${i.quantity} × ${i.name}`).join(", ");
  const wa = whatsappLink(`Hello ${site.name}, I just placed order ${success.orderId}: ${summary} (${formatPrice(success.total)}).`);
  return (
    <div className="py-5 text-center" role="status">
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-brand text-white shadow-lg shadow-brand/30">
        <CheckIcon className="size-8" />
      </div>
      <h3 className="mt-4 text-2xl font-extrabold text-ink">Thank you{success.name ? `, ${success.name}` : ""}!</h3>
      <p className="mt-2 text-muted">
        Your order has been received. We&apos;ll call you on <span className="font-semibold text-ink">{success.phone}</span> shortly to confirm delivery.
      </p>
      <div className="mx-auto mt-4 rounded-2xl bg-white p-4 text-left text-sm ring-1 ring-line">
        <div className="flex justify-between">
          <span className="text-muted">Order</span>
          <span className="font-semibold">{success.orderId}</span>
        </div>
        {success.items.map((i) => (
          <div key={i.name} className="mt-1 flex justify-between gap-3">
            <span className="text-muted">{i.quantity} ×</span>
            <span className="text-right font-semibold">{i.name}</span>
          </div>
        ))}
        <div className="mt-2 flex justify-between border-t border-line pt-2">
          <span className="text-muted">Total</span>
          <span className="font-bold text-brand">{formatPrice(success.total)}</span>
        </div>
      </div>
      {wa && (
        <a href={wa} target="_blank" rel="noopener" className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3.5 font-bold text-white shadow-md active:scale-[0.99]">
          <WhatsAppIcon className="size-6" /> Chat with us on WhatsApp
        </a>
      )}
      <button type="button" onClick={onDone} className="mt-3 w-full rounded-2xl border-2 border-line bg-white py-3 font-semibold text-ink">
        Continue shopping
      </button>
    </div>
  );
}
