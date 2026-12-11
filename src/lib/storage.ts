import "server-only";
import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// Product photos live in the Neon Object Storage bucket declared in neon.ts.
export const IMAGE_BUCKET = "product-images";

// Vercel reserves the AWS_* names for its own runtime, so production uses STORAGE_*.
// Locally, `neon deploy` / `neon env pull` writes AWS_* into .env.local, which we fall back to.
function config() {
  const env = process.env;
  const useStorage = Boolean(env.STORAGE_ENDPOINT);
  const endpoint = (useStorage ? env.STORAGE_ENDPOINT : env.AWS_ENDPOINT_URL_S3)?.replace(/\/+$/, "");
  const accessKeyId = useStorage ? env.STORAGE_ACCESS_KEY_ID : env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = useStorage ? env.STORAGE_SECRET_ACCESS_KEY : env.AWS_SECRET_ACCESS_KEY;
  const region = (useStorage ? env.STORAGE_REGION : env.AWS_REGION) || "us-east-2";
  if (!endpoint || !accessKeyId || !secretAccessKey) return null;
  return { endpoint, accessKeyId, secretAccessKey, region };
}

export function storageConfigured() {
  return config() !== null;
}

let client: S3Client | null = null;

/** Uploads a product photo and returns its public URL. */
export async function uploadProductImage(body: Uint8Array, contentType: string) {
  const cfg = config();
  if (!cfg) throw new Error("Photo storage isn't set up (STORAGE_* settings missing).");
  client ??= new S3Client({
    endpoint: cfg.endpoint,
    region: cfg.region,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
    forcePathStyle: true, // required by Neon
  });
  const ext = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
  // A new key per upload, so the long cache below never serves a stale photo.
  const key = `products/${randomUUID()}.${ext}`;
  await client.send(
    new PutObjectCommand({
      Bucket: IMAGE_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return `${cfg.endpoint}/${IMAGE_BUCKET}/${key}`;
}
