import { fetchJson } from './fetchJson';

type Entry = { expires: number; data: unknown };

const cache = new Map<string, Entry>();

/** In-browser GET cache: avoids a new Vercel invocation on every page change. */
export async function cachedFetchJson<T>(url: string, ttlMs: number): Promise<T> {
  const hit = cache.get(url);
  if (hit && hit.expires > Date.now()) return hit.data as T;
  const data = await fetchJson<T>(url);
  cache.set(url, { data, expires: Date.now() + ttlMs });
  return data;
}

export function setClientCache(url: string, data: unknown, ttlMs: number) {
  cache.set(url, { data, expires: Date.now() + ttlMs });
}

export function invalidateClientCache(prefix?: string) {
  if (!prefix) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key.startsWith(prefix) || key.includes(prefix)) cache.delete(key);
  }
}
