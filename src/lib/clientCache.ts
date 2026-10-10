import { fetchJson } from './fetchJson';

type Entry = { expires: number; data: unknown };

const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();

/** In-browser GET cache: avoids a new Vercel invocation on every page change. */
export async function cachedFetchJson<T>(url: string, ttlMs: number): Promise<T> {
  const hit = cache.get(url);
  if (hit && hit.expires > Date.now()) return hit.data as T;

  const pending = inflight.get(url);
  if (pending) return pending as Promise<T>;

  const request = fetchJson<T>(url)
    .then((data) => {
      cache.set(url, { data, expires: Date.now() + ttlMs });
      return data;
    })
    .finally(() => inflight.delete(url));
  inflight.set(url, request);
  return request;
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
