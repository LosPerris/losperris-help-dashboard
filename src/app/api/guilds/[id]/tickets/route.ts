import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { getGuildSettings, getSupabase, patchGuildSettings } from '@/lib/supabase';
import { isSnowflake } from '@/lib/snowflake';
import { apiFailure } from '@/lib/apiError';

const MAX_PANEL_JSON = 8000;

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const settings = await getGuildSettings(id);
  const panels: { messageId: string; config: unknown }[] = [];
  for (const [key, value] of Object.entries(settings)) {
    if (key.startsWith('ticket_panel_') || key.startsWith('ticket_config_')) {
      const messageId = key.replace('ticket_panel_', '').replace('ticket_config_', '');
      let config = value;
      if (typeof value === 'string') {
        try {
          config = JSON.parse(value);
        } catch {
          /* keep raw */
        }
      }
      panels.push({ messageId, config });
    }
  }

  const { data: openTickets } = await getSupabase()
    .from('tickets')
    .select('*')
    .eq('guild_id', id)
    .limit(50);

  return NextResponse.json({ panels, tickets: openTickets || [] });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id, { revalidate: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const body = await req.json().catch(() => null);
  const { messageId, config, delete: del } = (body || {}) as {
    messageId?: string;
    config?: Record<string, unknown>;
    delete?: boolean;
  };

  if (!messageId || !isSnowflake(messageId)) {
    return NextResponse.json({ error: 'messageId required' }, { status: 400 });
  }

  const key = `ticket_panel_${messageId}`;
  try {
    if (del) {
      await patchGuildSettings(id, { [key]: null });
      return NextResponse.json({ ok: true });
    }

    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      return NextResponse.json({ error: 'config required' }, { status: 400 });
    }

    const serialized = JSON.stringify(config);
    if (serialized.length > MAX_PANEL_JSON) {
      return NextResponse.json({ error: 'config is too long' }, { status: 400 });
    }

    await patchGuildSettings(id, { [key]: serialized });
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    return apiFailure(e, 'tickets patch');
  }
}
