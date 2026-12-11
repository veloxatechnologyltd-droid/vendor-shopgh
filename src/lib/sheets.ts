import "server-only";
import { JWT } from "google-auth-library";

/**
 * Minimal Google Sheets REST client using a service account.
 * The spreadsheet must be shared (Editor) with GOOGLE_SERVICE_ACCOUNT_EMAIL.
 */

const API = "https://sheets.googleapis.com/v4/spreadsheets";

export function sheetsConfigured() {
  return Boolean(
    process.env.GOOGLE_SHEET_ID &&
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY,
  );
}

let client: JWT | null = null;
function getClient() {
  if (!client) {
    client = new JWT({
      email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      // Vercel env vars store newlines as literal "\n".
      key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
  }
  return client;
}

async function call(path: string, init: RequestInit = {}) {
  const { token } = await getClient().getAccessToken();
  const res = await fetch(`${API}/${process.env.GOOGLE_SHEET_ID}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Google Sheets ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

const enc = encodeURIComponent;

export async function readRange(range: string): Promise<string[][]> {
  const data = await call(`/values/${enc(range)}`);
  return data.values ?? [];
}

/** Append rows. RAW input so customer text like "=..." is never run as a formula. */
export async function appendRows(range: string, rows: (string | number)[][]) {
  await call(
    `/values/${enc(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { method: "POST", body: JSON.stringify({ values: rows }) },
  );
}

export async function clearRange(range: string) {
  await call(`/values/${enc(range)}:clear`, { method: "POST" });
}

export async function writeRange(range: string, rows: (string | number)[][]) {
  await call(`/values/${enc(range)}?valueInputOption=RAW`, {
    method: "PUT",
    body: JSON.stringify({ values: rows }),
  });
}
