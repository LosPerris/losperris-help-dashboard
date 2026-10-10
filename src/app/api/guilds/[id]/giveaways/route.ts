import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { getSupabase } from '@/lib/supabase';
import { dbFailure } from '@/lib/apiError';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const { data, error } = await getSupabase()
    .from('giveaways')
    .select('*')
    .eq('guild_id', id)
    .order('end_time', { ascending: false })
    .limit(50);

  if (error) return dbFailure('giveaways list');
  return NextResponse.json({ giveaways: data || [] });
}
