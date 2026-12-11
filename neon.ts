import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: false,
  buckets: {
    // Product photos uploaded from /admin. Public read so the storefront can show them;
    // writes need the branch's S3 credentials (server only).
    "product-images": { access: "public_read" },
  },
  branch: (branch) => {
    if (branch.isDefault) return {};
    if (!branch.exists) return { ttl: "7d" };
    return {};
  },
});
