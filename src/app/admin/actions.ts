"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, createSession, destroySession, isAdmin } from "@/lib/auth";
import { getAllProducts, saveAllProducts, type Product } from "@/lib/products";

export type ActionState = { error?: string; ok?: string } | undefined;

async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin");
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function login(_: ActionState, formData: FormData): Promise<ActionState> {
  // Small delay to slow down password guessing.
  await new Promise((r) => setTimeout(r, 400));
  if (!checkPassword(String(formData.get("password") ?? ""))) {
    return { error: "Wrong password." };
  }
  await createSession();
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin");
}

export async function saveProduct(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const price = Number(String(formData.get("price") ?? "").replace(/[^\d.]/g, ""));
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();

  if (!name) return { error: "Name is required." };
  if (!Number.isFinite(price) || price <= 0) return { error: "Enter a valid price." };

  try {
    if (imageUrl && !/^https:\/\//.test(imageUrl)) return { error: "Image URL must start with https://" };

    const products = await getAllProducts();
    if (id) {
      const idx = products.findIndex((p) => p.id === id);
      if (idx === -1) return { error: "Product not found. Refresh and try again." };
      products[idx] = { ...products[idx], name, description, price, imageUrl };
    } else {
      products.push({
        id: `p-${Date.now().toString(36)}`,
        name,
        description,
        price,
        imageUrl,
        active: true,
      });
    }
    await saveAllProducts(products);
  } catch (err) {
    console.error("[admin] saveProduct", err);
    return { error: err instanceof Error ? err.message : "Could not save product." };
  }
  refresh();
  return { ok: id ? "Saved." : "Product added." };
}

async function mutate(fn: (products: Product[]) => Product[]) {
  await requireAdmin();
  await saveAllProducts(fn(await getAllProducts()));
  refresh();
}

export async function deleteProduct(formData: FormData) {
  const id = String(formData.get("id"));
  await mutate((ps) => ps.filter((p) => p.id !== id));
}

export async function toggleProduct(formData: FormData) {
  const id = String(formData.get("id"));
  await mutate((ps) => ps.map((p) => (p.id === id ? { ...p, active: !p.active } : p)));
}

export async function moveProduct(formData: FormData) {
  const id = String(formData.get("id"));
  const dir = formData.get("dir") === "up" ? -1 : 1;
  await mutate((ps) => {
    const i = ps.findIndex((p) => p.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ps.length) return ps;
    const next = [...ps];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
}
