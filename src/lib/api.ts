import "server-only";
import { cacheLife } from "next/cache";

// The Rust research server (vresearch-server). Every figure on the site comes
// from it; the site keeps no data of its own.
const BASE = process.env.VRESEARCH_API ?? "http://127.0.0.1:8787/api/v1";
const TOKEN = process.env.VRESEARCH_TOKEN;

type Params = Record<string, string | number | undefined>;

export function apiUrl(path: string, params: Params = {}) {
  const url = new URL(BASE.replace(/\/$/, "") + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  return url;
}

export async function apiFetch(path: string, params: Params = {}, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (TOKEN) headers.set("Authorization", `Bearer ${TOKEN}`);
  return fetch(apiUrl(path, params), { ...init, headers });
}

/**
 * A cached read. The reader rebuilds its table once a session (end of day), so
 * a few minutes of cache costs nothing. `null` when the server is down or says
 * no, so a page can show what it has instead of failing.
 */
export async function api<T>(path: string, params: Params = {}): Promise<T | null> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await apiFetch(path, params);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
