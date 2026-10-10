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

export async function getGuildSettings(guildId: string): Promise<Record<string, unknown>> {
  const { data, error } = await getSupabase().from('guilds').select('settings').eq('id', guildId).maybeSingle();
  if (error) {
    console.error('guild settings read failed', error.message);
    throw new Error('Request failed');
  }
  if (!data) return {};
  return (data.settings as Record<string, unknown>) || {};
}

export async function patchGuildSettings(guildId: string, patch: Record<string, unknown>) {
  const supabase = getSupabase();

  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await supabase.from('guilds').select('settings').eq('id', guildId).maybeSingle();
    if (error) {
      console.error('guild settings read failed', error.message);
      throw new Error('Request failed');
    }

    const current = (data?.settings as Record<string, unknown> | null) || {};
    const next = mergeSettings(current, patch);

    const { error: writeError } = await supabase.from('guilds').upsert(
      { id: guildId, settings: next },
      { onConflict: 'id' }
    );

    if (!writeError) return next;

    console.error('guild settings write failed', writeError.message, writeError.code);
    // brief pause then retry (concurrent write / transient)
    await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
  }

  throw new Error('Request failed');
}
