import 'server-only';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

function supabaseEnv() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  const role = jwtRole(key);
  if (role !== 'service_role') {
    throw new Error('La clave de Supabase no es service_role; el guardado no puede escribir guilds');
  }
  return { url, key };
}

function jwtRole(key: string): string {
  const part = key.split('.')[1];
  if (!part) return 'not-jwt';
  try {
    const json = JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as { role?: string };
    return json.role || 'unknown';
  } catch {
    return 'unreadable';
  }
}

type RestResult = { status: number; body: unknown };

async function rest(path: string, init: RequestInit): Promise<RestResult> {
  const { url, key } = supabaseEnv();
  const res = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = text;
    }
  }
  if (!res.ok) {
    const message =
      body && typeof body === 'object' && 'message' in body
        ? String((body as { message: unknown }).message)
        : `Supabase ${res.status}`;
    const code =
      body && typeof body === 'object' && 'code' in body ? String((body as { code: unknown }).code) : '';
    const err = new Error(message) as Error & { code?: string; status?: number };
    err.code = code;
    err.status = res.status;
    throw err;
  }
  return { status: res.status, body };
}

function asObject(raw: unknown): Record<string, unknown> | null {
  if (raw == null) return null;
  if (typeof raw === 'string') {
    try {
      return asObject(JSON.parse(raw) as unknown);
    } catch {
      return null;
    }
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) return null;
  return raw as Record<string, unknown>;
}

/** Same as the bot: read settings, do not invent defaults. */
export async function getGuildSettings(guildId: string): Promise<Record<string, unknown>> {
  const id = String(guildId);
  const { body } = await rest(`guilds?id=eq.${encodeURIComponent(id)}&select=settings`, { method: 'GET' });
  const row = Array.isArray(body) ? body[0] : null;
  return asObject(row && typeof row === 'object' ? (row as { settings?: unknown }).settings : null) ?? {};
}

function settingsOf(row: unknown): Record<string, unknown> {
  if (!row || typeof row !== 'object') return {};
  return asObject((row as { settings?: unknown }).settings) ?? {};
}

/**
 * Same write as the bot's update: change `settings` on the existing row.
 * The snowflake stays in the query string only — putting it in a JSON body
 * created a different row and the real one never changed.
 * The value returned is whatever Postgres sends back, not the in-memory object.
 */
export async function patchGuildSettings(guildId: string, patch: Record<string, unknown>) {
  const id = String(guildId);
  const filter = `guilds?id=eq.${encodeURIComponent(id)}&select=settings`;

  const read = await rest(filter, { method: 'GET' });
  const existing = Array.isArray(read.body) ? read.body[0] : null;
  if (!existing) throw new Error('No existe la fila de este servidor');

  const next: Record<string, unknown> = { ...settingsOf(existing) };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (value === null) delete next[key];
    else next[key] = value;
  }

  const updated = await rest(filter, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ settings: next }),
  });
  const written = Array.isArray(updated.body) ? updated.body[0] : null;
  const saved = settingsOf(written);

  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (value === null) {
      if (key in saved) throw new Error(`No se borró ${key}`);
      continue;
    }
    if (JSON.stringify(saved[key]) !== JSON.stringify(value)) {
      const keys = Object.keys(saved).slice(0, 8).join(', ') || '(vacío)';
      throw new Error(`No se guardó ${key}. La fila sigue con: ${keys}`);
    }
  }

  return saved;
}
