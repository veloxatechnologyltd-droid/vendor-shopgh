"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, createSession, destroySession, isAdmin } from "@/lib/auth";
import {
  createProduct,
  deleteProduct as removeProduct,
  moveProduct as reorderProduct,
  toggleProduct as flipProduct,
  updateProduct,
} from "@/lib/products";
import { ORDER_STATUSES, updateOrder, type OrderStatus } from "@/lib/orders";

export type ActionState = { error?: string; ok?: string } | undefined;

async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin");
}

function refreshProducts() {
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
  const name = String(formData.get("name") ?? "").trim().slice(0, 120);
  const description = String(formData.get("description") ?? "").trim().slice(0, 300);
  const price = Number(String(formData.get("price") ?? "").replace(/[^\d.]/g, ""));
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();

  if (!name) return { error: "Name is required." };
  if (!Number.isFinite(price) || price <= 0) return { error: "Enter a valid price." };
  if (imageUrl && !/^https:\/\//.test(imageUrl)) return { error: "Image URL must start with https://" };

  try {
    const input = { name, description, price, imageUrl };
    if (id) {
      if (!(await updateProduct(id, input))) return { error: "Product not found. Refresh and try again." };
    } else {
      await createProduct(input);
    }
  } catch (err) {
    console.error("[admin] saveProduct", err);
    return { error: "Could not save product. Please try again." };
  }
  refreshProducts();
  return { ok: id ? "Saved." : "Product added." };
}

export async function deleteProduct(formData: FormData) {
  await requireAdmin();
  await removeProduct(String(formData.get("id")));
  refreshProducts();
}

export async function toggleProduct(formData: FormData) {
  await requireAdmin();
  await flipProduct(String(formData.get("id")));
  refreshProducts();
}

export async function moveProduct(formData: FormData) {
  await requireAdmin();
  await reorderProduct(String(formData.get("id")), formData.get("dir") === "up" ? "up" : "down");
  refreshProducts();
}

export async function saveOrder(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as OrderStatus;
  const adminNotes = String(formData.get("adminNotes") ?? "").trim().slice(0, 500);
  if (!ORDER_STATUSES.includes(status)) return { error: "Invalid status." };
  try {
    await updateOrder(id, status, adminNotes);
  } catch (err) {
    console.error("[admin] saveOrder", err);
    return { error: "Could not update order." };
  }
  revalidatePath("/admin");
  return { ok: "Updated." };
}
