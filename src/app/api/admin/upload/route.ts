import { isAdmin } from "@/lib/auth";
import { storageConfigured, uploadProductImage } from "@/lib/storage";

const TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 4 * 1024 * 1024; // Vercel functions accept ~4.5 MB; the browser shrinks photos first.

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return Response.json({ error: "Please log in again." }, { status: 401 });
  }
  if (!storageConfigured()) {
    return Response.json({ error: "Photo storage isn't set up yet. Paste an image link instead." }, { status: 503 });
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "No photo received." }, { status: 400 });
  }
  if (!TYPES.has(file.type)) {
    return Response.json({ error: "Please use a JPG, PNG or WebP photo." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "That photo is too large (max 4 MB)." }, { status: 400 });
  }
  try {
    const url = await uploadProductImage(new Uint8Array(await file.arrayBuffer()), file.type);
    return Response.json({ url });
  } catch (err) {
    console.error("Photo upload failed", err);
    return Response.json({ error: "Upload failed. Please try again." }, { status: 502 });
  }
}
