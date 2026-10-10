import 'server-only';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { isSnowflake } from './snowflake';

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

/** Keep Discord snowflakes as strings — Number() loses precision above 2^53. */
function asGuildId(guildId: string): string {
  const id = String(guildId).trim();
  if (!isSnowflake(id)) {
    throw new Error('Invalid guild id');
  }
  return id;
}

/** Always return a plain JSON object (never a string / array / null). */
export function asSettingsObject(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return asSettingsObject(JSON.parse(raw) as unknown);
    } catch {
      return {};
    }
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) return {};
  try {
    return JSON.parse(JSON.stringify(raw)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function getGuildSettings(guildId: string): Promise<Record<string, unknown>> {
  const id = asGuildId(guildId);
  const { data, error } = await getSupabase().from('guilds').select('settings').eq('id', id).maybeSingle();
  if (error) {
    console.error('guild settings read failed', error.message);
    throw new Error('Request failed');
  }
  if (!data) return {};
  return asSettingsObject(data.settings);
}

/**
 * Write like a working bot PATCH: update by id in the query string only
 * (never put snowflake id in a JSON body where it can become a Number).
 * Insert only when the row is missing.
 */
export async function patchGuildSettings(guildId: string, patch: Record<string, unknown>) {
  const id = asGuildId(guildId);
  const supabase = getSupabase();

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabase.from('guilds').select('settings').eq('id', id).maybeSingle();
    if (error) {
      console.error('guild settings read failed', error.message);
      throw new Error('Request failed');
    }

    const current = asSettingsObject(data?.settings);
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) continue;
      current[key] = value;
    }
    const next = asSettingsObject(current);

    let writeError: { message: string; code?: string } | null = null;
    let written: { settings: unknown } | null = null;

    if (data) {
      // Id only in URL filter — matches the PATCH 204 that worked in Supabase logs.
      const res = await supabase.from('guilds').update({ settings: next }).eq('id', id).select('settings').maybeSingle();
      writeError = res.error;
      written = res.data;
    } else {
      // Insert: id MUST stay a string in the body (JSON string, not number).
      const res = await supabase
        .from('guilds')
        .insert({ id: id as unknown as string, settings: next })
        .select('settings')
        .maybeSingle();
      writeError = res.error;
      written = res.data;
    }

    if (!writeError && written) {
      // Confirm the row we read by snowflake actually has the patch.
      const verify = await supabase.from('guilds').select('settings').eq('id', id).maybeSingle();
      if (verify.error) {
        console.error('guild settings verify failed', verify.error.message);
        throw new Error('Request failed');
      }
      const verified = asSettingsObject(verify.data?.settings);
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined) continue;
        if (JSON.stringify(verified[key]) !== JSON.stringify(value)) {
          console.error('guild settings verify mismatch', {
            id,
            key,
            expected: value,
            got: verified[key],
          });
          throw new Error('Request failed');
        }
      }
      return verified;
    }

    console.error('guild settings write failed', writeError?.message, writeError?.code, {
      id,
      hadRow: Boolean(data),
    });
    await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
  }

  throw new Error('Request failed');
}
