import 'server-only';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { mergeSettings } from './settingsPatch';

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

/** Always return a plain JSON object (never a string / array / null). */
export function asSettingsObject(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return asSettingsObject(parsed);
    } catch {
      return {};
    }
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) return {};
  // Drop undefined / non-JSON values that Postgres rejects
  try {
    return JSON.parse(JSON.stringify(raw)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function getGuildSettings(guildId: string): Promise<Record<string, unknown>> {
  const { data, error } = await getSupabase().from('guilds').select('settings').eq('id', guildId).maybeSingle();
  if (error) {
    console.error('guild settings read failed', error.message);
    throw new Error('Request failed');
  }
  if (!data) return {};
  return asSettingsObject(data.settings);
}

export async function patchGuildSettings(guildId: string, patch: Record<string, unknown>) {
  const supabase = getSupabase();

  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await supabase.from('guilds').select('settings').eq('id', guildId).maybeSingle();
    if (error) {
      console.error('guild settings read failed', error.message);
      throw new Error('Request failed');
    }

    const current = asSettingsObject(data?.settings);
    // Keep patch as-is (null = delete key). Only sanitize the final JSON blob.
    const next = asSettingsObject(mergeSettings(current, patch));

    // Never filter/compare by the JSON column itself (that caused Postgres 22P02).
    let writeError;
    if (!data) {
      ({ error: writeError } = await supabase.from('guilds').insert({ id: guildId, settings: next }));
    } else {
      ({ error: writeError } = await supabase.from('guilds').update({ settings: next }).eq('id', guildId));
    }

    if (!writeError) return next;

    console.error('guild settings write failed', writeError.message, writeError.code);
    await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
  }

  throw new Error('Request failed');
}
