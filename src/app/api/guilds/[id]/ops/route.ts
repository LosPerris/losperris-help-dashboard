import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { getSupabase } from '@/lib/supabase';
import { dbFailure } from '@/lib/apiError';
import { fetchGuildMemberProfile } from '@/lib/discord';

type Ctx = { params: Promise<{ id: string }> };

const MAX_PROFILES = 40;

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const db = getSupabase();
  const [warnings, actions, giveaways, polls] = await Promise.all([
    db
      .from('warnings')
      .select('id,user_id,moderator_id,reason,timestamp')
      .eq('guild_id', id)
      .order('timestamp', { ascending: false })
      .limit(40),
    db
      .from('mod_actions')
      .select('id,type,user_id,moderator_id,reason,timestamp')
      .eq('guild_id', id)
      .order('timestamp', { ascending: false })
      .limit(40),
    db
      .from('giveaways')
      .select('message_id,prize,end_time,ended')
      .eq('guild_id', id)
      .order('end_time', { ascending: false })
      .limit(20),
    db
      .from('polls')
      .select('message_id,question,created_at,expires_at,ended')
      .eq('guild_id', id)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  if (warnings.error || actions.error || giveaways.error || polls.error) return dbFailure('ops list');

  const ids = [
    ...new Set(
      [...(warnings.data || []), ...(actions.data || [])].flatMap((r) =>
        [r.user_id, r.moderator_id].filter(Boolean).map(String)
      )
    ),
  ];
  const profiles = await Promise.all(ids.slice(0, MAX_PROFILES).map((uid) => fetchGuildMemberProfile(id, uid)));
  const people: Record<string, { name: string; username: string; avatar: string | null }> = {};
  profiles.forEach((p) => {
    if (p) people[p.id] = { name: p.name, username: p.username, avatar: p.avatar };
  });

  return NextResponse.json({
    warnings: warnings.data || [],
    actions: actions.data || [],
    giveaways: giveaways.data || [],
    polls: polls.data || [],
    people,
  });
}
