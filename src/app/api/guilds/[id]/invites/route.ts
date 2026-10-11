import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { createChannelInvite, DiscordApiError, fetchGuildChannels } from '@/lib/discord';
import { apiFailure } from '@/lib/apiError';
import { isSnowflake } from '@/lib/snowflake';
import { isDashboardOwner } from '@/lib/owner';

type Ctx = { params: Promise<{ id: string }> };

const ALLOWED_TYPES = new Set([0, 2, 5]); // text, voice, announcement
const MAX_USES = 100;
const ALLOWED_AGES = new Set([0, 1800, 3600, 21600, 43200, 86400, 604800]);

export async function POST(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id, { revalidate: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!isDashboardOwner(access.user.id)) {
    return NextResponse.json({ error: 'Solo el dueño del bot puede crear invitaciones' }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const channelId = typeof body?.channelId === 'string' ? body.channelId.trim() : '';
  const maxUses = Number(body?.maxUses ?? 1);
  const maxAge = Number(body?.maxAge ?? 86_400);

  if (!isSnowflake(channelId)) {
    return NextResponse.json({ error: 'Canal inválido' }, { status: 400 });
  }
  if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > MAX_USES) {
    return NextResponse.json({ error: 'Usos inválidos' }, { status: 400 });
  }
  if (!ALLOWED_AGES.has(maxAge)) {
    return NextResponse.json({ error: 'Duración inválida' }, { status: 400 });
  }

  try {
    const channels = await fetchGuildChannels(id);
    const channel = channels.find((c) => c.id === channelId);
    if (!channel || !ALLOWED_TYPES.has(channel.type)) {
      return NextResponse.json({ error: 'Canal no disponible' }, { status: 400 });
    }

    const invite = await createChannelInvite(channelId, { maxUses, maxAge });
    return NextResponse.json({
      invite: {
        ...invite,
        channelName: channel.name,
      },
    });
  } catch (e: unknown) {
    if (e instanceof DiscordApiError && e.status === 403) {
      return NextResponse.json(
        { error: 'El bot no puede crear invitaciones en ese canal' },
        { status: 403 }
      );
    }
    return apiFailure(e, 'create invite');
  }
}
