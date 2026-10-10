import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { getGuildSettings, patchGuildSettings } from '@/lib/supabase';
import { withDefaults } from '@/lib/guildConfig';
import { buildSettingsPatch } from '@/lib/settingsPatch';
import { apiFailure } from '@/lib/apiError';
import { jsonPrivate } from '@/lib/httpCache';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  try {
    const settings = withDefaults(await getGuildSettings(id));
    return jsonPrivate({ settings }, 20);
  } catch (e: unknown) {
    return apiFailure(e, 'settings get');
  }
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id, { revalidate: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const built = buildSettingsPatch(body);
  if ('error' in built) return NextResponse.json({ error: built.error }, { status: 400 });

  try {
    const settings = withDefaults(await patchGuildSettings(id, built.patch));
    return NextResponse.json({ settings, ok: true });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Request failed';
    console.error('settings patch', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
