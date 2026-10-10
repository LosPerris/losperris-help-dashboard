import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { fetchGuildChannels } from '@/lib/discord';
import { apiFailure } from '@/lib/apiError';
import { jsonPrivate } from '@/lib/httpCache';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  try {
    const channels = await fetchGuildChannels(id);
    const filtered = channels
      .filter((c) => [0, 2, 4, 5].includes(c.type)) // text, voice, category, announcement
      .map((c) => ({ id: c.id, name: c.name, type: c.type, parent_id: c.parent_id }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return jsonPrivate({ channels: filtered }, 120);
  } catch (e: unknown) {
    return apiFailure(e, 'channels list');
  }
}
