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

/**
 * Port of DatabaseManager.setGuildConfig / writeGuildSettings:
 * ensure row, read settings, assign keys, update by id.
 * The bot then filters by the previous settings blob; if that compare
 * fails (dashboard saw Postgres 22P02), it falls through to the same
 * upsert({ id, settings }) the bot uses as fallback.
 * Success only when PostgREST returns the row (a 204 with 0 rows is not a save).
 */
export async function patchGuildSettings(guildId: string, patch: Record<string, unknown>) {
  const id = String(guildId);

  // bot ensureGuild — id stays a JSON string (snowflake)
  await rest('guilds?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify({ id }),
  }).catch((e: Error & { code?: string }) => {
    if (e.code === '23505') return;
    throw e;
  });

  let last: Record<string, unknown> = {};

  for (let attempt = 0; attempt < 5; attempt++) {
    const { body } = await rest(`guilds?id=eq.${encodeURIComponent(id)}&select=settings`, { method: 'GET' });
    const row = Array.isArray(body) ? body[0] : null;
    const raw = row && typeof row === 'object' ? (row as { settings?: unknown }).settings : null;
    const current = raw === undefined ? null : asObject(raw);
    const hadNullSettings = raw == null;

    const next: Record<string, unknown> = current ? { ...current } : {};
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) continue;
      // bot setGuildConfig: current[key] = value (null included)
      next[key] = value;
    }
    last = next;

    const filter = hadNullSettings ? `id=eq.${encodeURIComponent(id)}&settings=is.null` : `id=eq.${encodeURIComponent(id)}`;
    try {
      const updated = await rest(`guilds?${filter}&select=id`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ settings: next }),
      });
      const rows = Array.isArray(updated.body) ? updated.body : [];
      if (rows.length) return next;
    } catch (e) {
      const err = e as Error & { code?: string };
      // invalid json filter — same class of error the dashboard hit before. Use fallback.
      if (err.code !== '22P02') throw e;
      break;
    }
  }

  const fallback = await rest('guilds?on_conflict=id&select=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({ id, settings: last }),
  });
  const rows = Array.isArray(fallback.body) ? fallback.body : [];
  if (!rows.length) throw new Error('No se escribió la fila del servidor');

  const check = await rest(`guilds?id=eq.${encodeURIComponent(id)}&select=settings`, { method: 'GET' });
  const savedRow = Array.isArray(check.body) ? check.body[0] : null;
  const saved = asObject(savedRow && typeof savedRow === 'object' ? (savedRow as { settings?: unknown }).settings : null) ?? {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (JSON.stringify(saved[key]) !== JSON.stringify(value)) {
      throw new Error('Los cambios no quedaron en la base de datos');
    }
  }
  return saved;
}
