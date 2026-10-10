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
  if (error || !data) return {};
  return (data.settings as Record<string, unknown>) || {};
}

export async function patchGuildSettings(guildId: string, patch: Record<string, unknown>) {
  const supabase = getSupabase();
  let last = mergeSettings({}, patch);

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabase.from('guilds').select('settings').eq('id', guildId).maybeSingle();
    if (error) {
      console.error('guild settings read failed');
      throw new Error('Request failed');
    }

    const current = (data?.settings as Record<string, unknown> | null) ?? null;
    const next = mergeSettings(current || {}, patch);
    last = next;

    if (!data) {
      const inserted = await supabase.from('guilds').insert({ id: guildId, settings: next }).select('id');
      if (!inserted.error && inserted.data?.length) return next;
      continue;
    }

    let query = supabase.from('guilds').update({ settings: next }).eq('id', guildId);
    query = current === null ? query.is('settings', null) : query.eq('settings', current);
    const updated = await query.select('id');
    if (updated.error) {
      console.error('guild settings write failed');
      throw new Error('Request failed');
    }
    if (updated.data?.length) return next;
  }

  const fallback = await supabase.from('guilds').upsert({ id: guildId, settings: last });
  if (fallback.error) {
    console.error('guild settings fallback failed');
    throw new Error('Request failed');
  }
  return last;
}
