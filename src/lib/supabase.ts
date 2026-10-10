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
  try {
    return JSON.parse(JSON.stringify(raw)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

async function ensureGuild(guildId: string) {
  // Same as bot DatabaseManager.ensureGuild
  const { error } = await getSupabase()
    .from('guilds')
    .upsert({ id: guildId }, { onConflict: 'id', ignoreDuplicates: true });
  if (error) {
    console.error('ensureGuild failed', error.message, error.code);
    throw new Error('Request failed');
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

/**
 * Same write path as the bot's setGuildConfig / writeGuildSettings:
 * ensure row → read → mutate keys → upsert({ id, settings }) onConflict id.
 * Never filter by the JSON column (that caused Postgres 22P02).
 */
export async function patchGuildSettings(guildId: string, patch: Record<string, unknown>) {
  const supabase = getSupabase();
  await ensureGuild(guildId);

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabase.from('guilds').select('settings').eq('id', guildId).maybeSingle();
    if (error) {
      console.error('guild settings read failed', error.message);
      throw new Error('Request failed');
    }

    const current = asSettingsObject(data?.settings);
    // Mirror bot: assign keys (including null), do not drop them before write.
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) continue;
      current[key] = value;
    }
    const next = asSettingsObject(current);

    const { data: written, error: writeError } = await supabase
      .from('guilds')
      .upsert({ id: guildId, settings: next }, { onConflict: 'id' })
      .select('settings')
      .single();

    if (!writeError && written) {
      return asSettingsObject(written.settings);
    }

    console.error('guild settings write failed', writeError?.message, writeError?.code);
    await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
  }

  throw new Error('Request failed');
}
