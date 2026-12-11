import type { Metadata } from "next";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { getAllProducts } from "@/lib/products";
import { sheetsConfigured } from "@/lib/sheets";
import { formatPrice, site } from "@/lib/site";
import { LoginForm, ProductForm } from "./AdminForms";
import { deleteProduct, logout, moveProduct, toggleProduct } from "./actions";

export const metadata: Metadata = { title: `Admin | ${site.name}`, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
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

  const products = await getAllProducts();
  const sheetUrl = process.env.GOOGLE_SHEET_ID
    ? `https://docs.google.com/spreadsheets/d/${process.env.GOOGLE_SHEET_ID}`
    : null;

  return (
    <Shell
      right={
        <form action={logout}>
          <button className="text-sm font-semibold text-white/90 underline">Log out</button>
        </form>
      }
    >
      {!sheetsConfigured() && (
        <p className="rounded-xl bg-yellow-50 p-3 text-sm text-yellow-800 ring-1 ring-yellow-200">
          Demo mode: Google Sheets isn&apos;t configured, so changes are kept in memory only.
        </p>
      )}

      {sheetUrl && (
        <a href={sheetUrl} target="_blank" rel="noopener" className="flex items-center justify-between rounded-2xl bg-brand p-4 font-bold text-white shadow-md">
          View orders in Google Sheets <span aria-hidden>→</span>
        </a>
      )}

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
    </Shell>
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
        <p className="font-extrabold uppercase tracking-wide">{site.name} · Admin</p>
        {right}
      </header>
      <main className="space-y-5 p-4">{children}</main>
    </div>
  );
}
