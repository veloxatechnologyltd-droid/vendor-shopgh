import { isAdmin } from "@/lib/auth";
import { UTM_KEYS, itemsSummary, listOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

// Quote every cell and neutralise leading = + - @ so spreadsheet apps never run customer text as a formula.
function cell(v: string | number) {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

// +233559876543 -> "055 987 6543" (readable, and spreadsheets won't mangle it into a number).
function localPhone(p: string) {
  const m = p.match(/^\+233(\d{2})(\d{3})(\d{4})$/);
  return m ? `0${m[1]} ${m[2]} ${m[3]}` : p;
}

export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });

  const orders = await listOrders(undefined, 100_000);
  const header = [
    "Date", "Order ID", "Status", "Name", "Phone", "Location", "Items", "Qty", "Total", "Customer note", "Admin notes", ...UTM_KEYS, "Landing page",
  ];
  const rows = orders.map((o) => [
    o.createdAt.toLocaleString("en-GB", { timeZone: "Africa/Accra" }),
    o.id, o.status, o.name, localPhone(o.phone), o.location, itemsSummary(o.items),
    o.items.reduce((n, i) => n + i.quantity, 0), o.total, o.notes, o.adminNotes, ...UTM_KEYS.map((k) => o.utm[k]), o.landingPage,
  ]);
  const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const date = new Date().toISOString().slice(0, 10);

  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
