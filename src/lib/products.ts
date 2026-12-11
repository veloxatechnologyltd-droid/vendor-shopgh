import "server-only";
import {
  clearRange,
  readRange,
  sheetsConfigured,
  writeRange,
} from "./sheets";

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  active: boolean;
};

// "Products" tab columns: id | name | description | price | image_url | active
const TAB = "Products";
const HEADER = ["id", "name", "description", "price", "image_url", "active"];

// Used when Google Sheets isn't configured (local development).
const demoStore: Product[] = [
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
];

function fromRow(row: string[]): Product | null {
  const [id, name, description = "", price, imageUrl = "", active = "TRUE"] =
    row;
  if (!id || !name) return null;
  return {
    id,
    name,
    description,
    price: Number(String(price).replace(/[^\d.]/g, "")) || 0,
    imageUrl,
    active: !/^(false|no|0)$/i.test(active.trim()),
  };
}

function toRow(p: Product) {
  return [p.id, p.name, p.description, p.price, p.imageUrl, p.active ? "TRUE" : "FALSE"];
}

export async function getAllProducts(): Promise<Product[]> {
  if (!sheetsConfigured()) return [...demoStore];
  const rows = await readRange(`${TAB}!A2:F`);
  return rows.map(fromRow).filter((p): p is Product => p !== null);
}

export async function getActiveProducts() {
  return (await getAllProducts()).filter((p) => p.active);
}

export async function getProduct(id: string) {
  return (await getAllProducts()).find((p) => p.id === id) ?? null;
}

/** Rewrites the whole Products tab. Fine for a small catalogue. */
export async function saveAllProducts(products: Product[]) {
  if (!sheetsConfigured()) {
    demoStore.splice(0, demoStore.length, ...products);
    return;
  }
  await clearRange(`${TAB}!A:F`);
  await writeRange(`${TAB}!A1`, [HEADER, ...products.map(toRow)]);
}
