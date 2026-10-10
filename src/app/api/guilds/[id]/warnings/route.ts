import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { getSupabase } from '@/lib/supabase';
import { dbFailure } from '@/lib/apiError';
import { fetchGuildMemberProfile } from '@/lib/discord';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const { data, error } = await getSupabase()
    .from('warnings')
    .select('id,user_id,moderator_id,reason,timestamp')
    .eq('guild_id', id)
    .order('timestamp', { ascending: false })
    .limit(100);

  if (error) return dbFailure('warnings list');
  const rows = data || [];
  const ids = [...new Set(rows.flatMap((w) => [w.user_id, w.moderator_id].filter(Boolean).map(String)))];
  const profiles = await Promise.all(ids.slice(0, 20).map((uid) => fetchGuildMemberProfile(id, uid)));
  const people: Record<string, { name: string; username: string; avatar: string | null }> = {};
  profiles.forEach((p) => {
    if (p) people[p.id] = { name: p.name, username: p.username, avatar: p.avatar };
  });
  return NextResponse.json({ warnings: rows, people });
}
