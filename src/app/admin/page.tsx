import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { dbConfigured } from "@/lib/db";
import { ORDER_STATUSES, itemsSummary, listOrders, orderCounts, type Order, type OrderStatus } from "@/lib/orders";
import { getAllProducts } from "@/lib/products";
import { formatPrice, site } from "@/lib/site";
import { LoginForm, OrderForm, ProductForm } from "./AdminForms";
import { deleteProduct, logout, moveProduct, toggleProduct } from "./actions";

export const metadata: Metadata = { title: `Admin | ${site.name}`, robots: { index: false } };
export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New",
  called: "Called",
  confirmed: "Confirmed",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
const STATUS_STYLE: Record<OrderStatus, string> = {
  new: "bg-brand text-white",
  called: "bg-blue-100 text-blue-800",
  confirmed: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-gray-200 text-gray-600",
};

type SearchParams = Promise<{ tab?: string; status?: string }>;

export default async function AdminPage({ searchParams }: { searchParams: SearchParams }) {
  if (!adminConfigured()) {
    return (
      <Shell>
        <p className="rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800 ring-1 ring-yellow-200">
          Admin isn&apos;t set up yet. Add the ADMIN_PASSWORD and SESSION_SECRET environment variables (16+ characters), then redeploy.
        </p>
      </Shell>
    );
  }
  if (!(await isAdmin())) {
    return (
      <Shell>
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-line">
          <h1 className="mb-4 text-xl font-extrabold">Admin login</h1>
          <LoginForm />
        </div>
      </Shell>
    );
  }

  const { tab, status } = await searchParams;
  const activeTab = tab === "products" ? "products" : "orders";

  return (
    <Shell
      right={
        <form action={logout}>
          <button className="text-sm font-semibold text-white/90 underline">Log out</button>
        </form>
      }
    >
      {!dbConfigured() && (
        <p className="rounded-xl bg-yellow-50 p-3 text-sm text-yellow-800 ring-1 ring-yellow-200">
          Demo mode: the database isn&apos;t connected (DATABASE_URL missing), so orders and products are kept in memory only.
        </p>
      )}

      <nav className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1 ring-1 ring-line">
        {(["orders", "products"] as const).map((t) => (
          <Link
            key={t}
            href={t === "orders" ? "/admin" : "/admin?tab=products"}
            className={`rounded-xl py-2.5 text-center font-bold capitalize ${activeTab === t ? "bg-brand text-white" : "text-muted"}`}
          >
            {t}
          </Link>
        ))}
      </nav>

      {activeTab === "orders" ? (
        <OrdersTab status={ORDER_STATUSES.includes(status as OrderStatus) ? (status as OrderStatus) : undefined} />
      ) : (
        <ProductsTab />
      )}
    </Shell>
  );
}

async function OrdersTab({ status }: { status?: OrderStatus }) {
  const [orders, counts] = await Promise.all([listOrders(status), orderCounts()]);
  const filters: (OrderStatus | undefined)[] = [undefined, ...ORDER_STATUSES];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold">Orders</h2>
        <a href="/admin/orders.csv" className="text-sm font-semibold text-brand underline">
          Download CSV
        </a>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {filters.map((s) => {
          const active = s === status;
          return (
            <Link
              key={s ?? "all"}
              href={s ? `/admin?status=${s}` : "/admin"}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${active ? "bg-ink text-white ring-ink" : "bg-white text-ink ring-line"}`}
            >
              {s ? STATUS_LABEL[s] : "All"} <span className="opacity-70">{counts[s ?? "all"]}</span>
            </Link>
          );
        })}
      </div>

      {orders.length === 0 && (
        <p className="rounded-2xl bg-white p-6 text-center text-muted ring-1 ring-line">
          {status ? `No ${STATUS_LABEL[status].toLowerCase()} orders.` : "No orders yet. They'll appear here as customers order."}
        </p>
      )}

      {orders.map((o) => (
        <OrderCard key={o.id} order={o} />
      ))}
      {orders.length === 200 && <p className="text-center text-sm text-muted">Showing the latest 200. Download the CSV for all orders.</p>}
    </section>
  );
}

function OrderCard({ order: o }: { order: Order }) {
  const waDigits = o.phone.replace(/\D/g, "");
  const waText = `Hello ${o.name.split(" ")[0]}, this is ${site.name} about your order ${o.id} (${itemsSummary(o.items)}). `;
  const when = o.createdAt.toLocaleString("en-GB", {
    timeZone: "Africa/Accra",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const source = [o.utm.utm_source, o.utm.utm_campaign, o.utm.utm_content].filter(Boolean).join(" · ");

  return (
    <details className="rounded-2xl bg-white shadow-sm ring-1 ring-line" open={o.status === "new"}>
      <summary className="flex cursor-pointer list-none items-start gap-3 p-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate font-bold">{o.name}</p>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_STYLE[o.status]}`}>{STATUS_LABEL[o.status]}</span>
          </div>
          <p className="truncate text-sm text-ink">
            {itemsSummary(o.items)} · <span className="font-bold text-brand">{formatPrice(o.total)}</span>
          </p>
          <p className="text-xs text-muted">
            {when} · {o.id}
          </p>
        </div>
      </summary>
      <div className="space-y-3 border-t border-line p-3 text-sm">
        <ul className="divide-y divide-line rounded-xl bg-cream px-3">
          {o.items.map((i) => (
            <li key={i.productId + i.name} className="flex justify-between gap-3 py-1.5">
              <span>
                {i.quantity} × {i.name}
              </span>
              <span className="shrink-0 font-semibold">{formatPrice(i.price * i.quantity)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-3 py-1.5 font-bold">
            <span>Total</span>
            <span className="text-brand">{formatPrice(o.total)}</span>
          </li>
        </ul>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-muted">Phone</dt>
          <dd className="font-semibold">{o.phone}</dd>
          <dt className="text-muted">Location</dt>
          <dd>{o.location}</dd>
          {o.notes && (
            <>
              <dt className="text-muted">Note</dt>
              <dd>{o.notes}</dd>
            </>
          )}
          {source && (
            <>
              <dt className="text-muted">From ad</dt>
              <dd className="break-words">{source}</dd>
            </>
          )}
        </dl>
        <div className="grid grid-cols-2 gap-2">
          <a href={`tel:${o.phone}`} className="rounded-xl bg-ink py-2.5 text-center font-bold text-white">
            Call
          </a>
          <a
            href={`https://wa.me/${waDigits}?text=${encodeURIComponent(waText)}`}
            target="_blank"
            rel="noopener"
            className="rounded-xl bg-[#25D366] py-2.5 text-center font-bold text-white"
          >
            WhatsApp
          </a>
        </div>
        <OrderForm id={o.id} status={o.status} adminNotes={o.adminNotes} statuses={ORDER_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
      </div>
    </details>
  );
}

async function ProductsTab() {
  const products = await getAllProducts();
  return (
    <>
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-line">
        <h2 className="mb-3 text-lg font-extrabold">Add a product</h2>
        <ProductForm />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold">Products ({products.length})</h2>
        {products.map((p, i) => (
          <details key={p.id} className="rounded-2xl bg-white shadow-sm ring-1 ring-line">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.imageUrl || "https://placehold.co/120x120/png"} alt="" className="size-14 rounded-lg object-contain" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.name}</p>
                <p className="text-sm font-semibold text-brand">{formatPrice(p.price)}</p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${p.active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"}`}>
                {p.active ? "Live" : "Hidden"}
              </span>
            </summary>
            <div className="space-y-3 border-t border-line p-3">
              <ProductForm product={p} />
              <div className="grid grid-cols-4 gap-2 text-sm font-semibold">
                <RowAction action={moveProduct} id={p.id} extra={{ dir: "up" }} disabled={i === 0}>↑ Up</RowAction>
                <RowAction action={moveProduct} id={p.id} extra={{ dir: "down" }} disabled={i === products.length - 1}>↓ Down</RowAction>
                <RowAction action={toggleProduct} id={p.id}>{p.active ? "Hide" : "Show"}</RowAction>
                <RowAction action={deleteProduct} id={p.id} danger>Delete</RowAction>
              </div>
            </div>
          </details>
        ))}
      </section>
    </>
  );
}

function RowAction({
  action,
  id,
  extra,
  disabled,
  danger,
  children,
}: {
  action: (fd: FormData) => Promise<void>;
  id: string;
  extra?: Record<string, string>;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      {extra && Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button
        disabled={disabled}
        className={`w-full rounded-xl border-2 py-2 disabled:opacity-40 ${danger ? "border-red-200 text-red-600" : "border-line text-ink"}`}
      >
        {children}
      </button>
    </form>
  );
}

function Shell({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-md bg-cream">
      <header className="sticky top-0 z-10 flex items-center justify-between bg-brand px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <Image src="/logo.png" alt="" width={36} height={36} className="size-9 shrink-0" />
          <p className="font-extrabold uppercase tracking-wide">{site.name} · Admin</p>
        </div>
        {right}
      </header>
      <main className="space-y-4 p-4">{children}</main>
    </div>
  );
}
