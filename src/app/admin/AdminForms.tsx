"use client";

import { useActionState, useRef, useState } from "react";
import { login, saveOrder, saveProduct, type ActionState } from "./actions";

const input =
  "w-full rounded-xl border-2 border-line bg-white px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-4 focus:ring-brand/15";
const btn =
  "rounded-xl bg-brand px-4 py-2.5 font-bold text-white transition hover:bg-brand-dark disabled:opacity-60";

export function LoginForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(login, undefined);
  return (
    <form action={action} className="space-y-3">
      <input name="password" type="password" autoComplete="current-password" placeholder="Admin password" className={input} required autoFocus />
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button className={`${btn} w-full`} disabled={pending}>
        {pending ? "Checking…" : "Log in"}
      </button>
    </form>
  );
}

/** Shrinks phone photos before upload: faster uploads and faster page loads for customers. */
async function resizeImage(file: File, max = 1000): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // flatten transparent PNGs onto white
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

type ProductFormProps = {
  product?: { id: string; name: string; description: string; price: number; imageUrl: string };
};

async function uploadToCloudinary(file: File): Promise<string> {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) {
    throw new Error("Photo upload isn't set up yet (Cloudinary settings missing). Paste an image link instead.");
  }
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", preset);
  body.append("folder", "vendor-shop-gh/products");
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) {
    throw new Error(data?.error?.message ?? "Upload failed. Check your connection and try again.");
  }
  return data.secure_url as string;
}

export function ProductForm({ product }: ProductFormProps) {
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [preview, setPreview] = useState(product?.imageUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<ActionState, FormData>(async (prev, fd) => {
    const result = await saveProduct(prev, fd);
    // Clear the "add product" form after a successful add.
    if (result?.ok && !product) {
      formRef.current?.reset();
      setPreview("");
      setImageUrl("");
    }
    return result;
  }, undefined);

  // Photos go straight from the browser to Cloudinary; only the resulting link is saved.
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setUploadError("");
    try {
      const small = await resizeImage(file);
      setPreview(URL.createObjectURL(small));
      const url = await uploadToCloudinary(small);
      setImageUrl(url);
    } catch (err) {
      setPreview(imageUrl);
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form ref={formRef} action={action} className="space-y-3">
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-dashed border-line bg-white text-xs text-muted"
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="size-full object-contain" />
          ) : (
            <span>Tap to add photo</span>
          )}
          {uploading && (
            <span className="absolute inset-0 grid place-items-center bg-white/70">
              <span className="size-6 animate-spin rounded-full border-2 border-brand/30 border-t-brand" />
            </span>
          )}
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
        <div className="flex-1 space-y-2">
          <input name="name" defaultValue={product?.name} placeholder="Product name" className={input} required />
          <input name="price" defaultValue={product?.price} inputMode="decimal" placeholder="Price (GH₵)" className={input} required />
        </div>
      </div>
      <textarea name="description" defaultValue={product?.description} rows={2} placeholder="Short description" className={`${input} resize-none`} />
      <details className="text-sm text-muted">
        <summary className="cursor-pointer">Or paste an image link</summary>
        <input
          name="imageUrl"
          value={imageUrl}
          placeholder="https://…"
          className={`${input} mt-2`}
          onChange={(e) => {
            setImageUrl(e.target.value);
            setPreview(e.target.value);
          }}
        />
      </details>
      {uploadError && <p className="text-sm text-red-600">{uploadError}</p>}
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-sm text-green-700">{state.ok}</p>}
      <button className={`${btn} w-full`} disabled={pending || uploading}>
        {uploading ? "Uploading photo…" : pending ? "Saving…" : product ? "Save changes" : "Add product"}
      </button>
    </form>
  );
}

export function OrderForm({
  id,
  status,
  adminNotes,
  statuses,
}: {
  id: string;
  status: string;
  adminNotes: string;
  statuses: { value: string; label: string }[];
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveOrder, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <select name="status" defaultValue={status} className={input}>
        {statuses.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <textarea name="adminNotes" defaultValue={adminNotes} rows={2} placeholder="Your notes (e.g. delivering Friday, paid MoMo)" className={`${input} resize-none text-sm`} />
      <div className="flex items-center gap-3">
        <button className={`${btn} flex-1`} disabled={pending}>
          {pending ? "Saving…" : "Update order"}
        </button>
        {state?.ok && <span className="text-sm text-green-700">{state.ok}</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
