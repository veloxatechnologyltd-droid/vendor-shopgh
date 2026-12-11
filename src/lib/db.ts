import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export function dbConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

let client: NeonQueryFunction<false, false> | null = null;

/** Neon serverless driver over HTTP: one round trip per query, ideal for Vercel functions. */
export function sql() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  client ??= neon(process.env.DATABASE_URL);
  return client;
}
