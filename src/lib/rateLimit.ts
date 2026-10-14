import { NextResponse } from 'next/server';

/**
 * Límite simple en memoria para escrituras: N peticiones por usuario y servidor en una
 * ventana deslizante. Solo protege cada instancia del servidor (no se comparte entre réplicas).
 */
const WINDOW_MS = 60_000;
const MAX_HITS = 20;
const MAX_BUCKETS = 5_000;

const buckets = new Map<string, number[]>();
let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < WINDOW_MS && buckets.size < MAX_BUCKETS) return;
  lastSweep = now;
  for (const [key, hits] of buckets) {
    if (!hits.length || now - hits[hits.length - 1] >= WINDOW_MS) buckets.delete(key);
  }
  // Tope duro: si aún hay demasiadas claves, se descartan las más antiguas.
  while (buckets.size > MAX_BUCKETS) buckets.delete(buckets.keys().next().value as string);
}

/** true = permitido; false = superó el límite. */
export function hitRateLimit(key: string, now = Date.now(), max = MAX_HITS): boolean {
  sweep(now);
  const hits = (buckets.get(key) || []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= max) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.delete(key); // reinsertar = orden de uso más reciente
  buckets.set(key, hits);
  return true;
}

/** Respuesta 429 si el usuario superó el límite de escrituras en este servidor; si no, null. */
export function writeRateLimit(userId: string, guildId: string): NextResponse | null {
  if (hitRateLimit(`${userId}:${guildId}`)) return null;
  return NextResponse.json(
    { error: 'Demasiados cambios seguidos. Espera un momento y vuelve a intentarlo.' },
    { status: 429, headers: { 'Retry-After': '60' } }
  );
}

export function resetRateLimitForTests() {
  buckets.clear();
  lastSweep = 0;
}
