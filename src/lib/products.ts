import "server-only";
import { dbConfigured, sql } from "./db";

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  active: boolean;
};

type Row = {
  id: string;
  name: string;
  description: string;
  price: string;
  image_url: string;
  active: boolean;
};

const fromRow = (r: Row): Product => ({
  id: r.id,
  name: r.name,
  description: r.description,
  price: Number(r.price),
  imageUrl: r.image_url,
  active: r.active,
});

// Used when DATABASE_URL isn't set (local development without a database).
const g = globalThis as typeof globalThis & { __vsgDemoProducts?: Product[] };
const demoStore: Product[] = (g.__vsgDemoProducts ??= [
  {
    id: "demo-1",
    name: "Adjustable Dumbbells",
    description: "Pair of quick-adjust dumbbells for home workouts.",
    price: 750,
    imageUrl: "https://placehold.co/600x600/png?text=Dumbbells",
    active: true,
  },
  {
    id: "demo-2",
    name: "Bluetooth Soundbar",
    description: "Slim soundbar with remote. Big sound for any TV.",
    price: 450,
    imageUrl: "https://placehold.co/600x600/png?text=Soundbar",
    active: true,
  },
]);

export async function getAllProducts(): Promise<Product[]> {
  if (!dbConfigured()) return [...demoStore];
  const rows = await sql()`
    SELECT id, name, description, price, image_url, active
    FROM products ORDER BY sort_order, created_at`;
  return (rows as Row[]).map(fromRow);
}

export async function getActiveProducts() {
  return (await getAllProducts()).filter((p) => p.active);
}

export async function getProduct(id: string): Promise<Product | null> {
  if (!dbConfigured()) return demoStore.find((p) => p.id === id) ?? null;
  const rows = await sql()`
    SELECT id, name, description, price, image_url, active FROM products WHERE id = ${id}`;
  return rows[0] ? fromRow(rows[0] as Row) : null;
}

type ProductInput = Pick<Product, "name" | "description" | "price" | "imageUrl">;

export async function createProduct(input: ProductInput) {
  const id = `p-${Date.now().toString(36)}`;
  if (!dbConfigured()) {
    demoStore.push({ id, ...input, active: true });
    return;
  }
  await sql()`
    INSERT INTO products (id, name, description, price, image_url, sort_order)
    VALUES (${id}, ${input.name}, ${input.description}, ${input.price}, ${input.imageUrl},
            (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM products))`;
}

/** Returns false if the product doesn't exist. */
export async function updateProduct(id: string, input: ProductInput) {
  if (!dbConfigured()) {
    const p = demoStore.find((x) => x.id === id);
    if (p) Object.assign(p, input);
    return Boolean(p);
  }
  const rows = await sql()`
    UPDATE products SET name = ${input.name}, description = ${input.description},
      price = ${input.price}, image_url = ${input.imageUrl}
    WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function deleteProduct(id: string) {
  if (!dbConfigured()) {
    const i = demoStore.findIndex((p) => p.id === id);
    if (i >= 0) demoStore.splice(i, 1);
    return;
  }
  await sql()`DELETE FROM products WHERE id = ${id}`;
}

export async function toggleProduct(id: string) {
  if (!dbConfigured()) {
    const p = demoStore.find((x) => x.id === id);
    if (p) p.active = !p.active;
    return;
  }
  await sql()`UPDATE products SET active = NOT active WHERE id = ${id}`;
}

/** Swap a product with its neighbour in display order. */
export async function moveProduct(id: string, dir: "up" | "down") {
  const list = await getAllProducts();
  const i = list.findIndex((p) => p.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  if (!dbConfigured()) {
    demoStore.splice(0, demoStore.length, ...list);
    return;
  }
  // Renumber everything so ordering stays consistent even if sort_order had gaps or ties.
  const ids = list.map((p) => p.id);
  await sql()`
    UPDATE products p SET sort_order = o.ord
    FROM unnest(${ids}::text[]) WITH ORDINALITY AS o(id, ord)
    WHERE p.id = o.id`;
}
