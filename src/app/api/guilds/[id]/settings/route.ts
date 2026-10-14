import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { writeRateLimit } from '@/lib/rateLimit';
import { getGuildSettings, patchGuildSettings } from '@/lib/supabase';
import { withDefaults } from '@/lib/guildConfig';
import { buildSettingsPatch } from '@/lib/settingsPatch';
import { apiFailure } from '@/lib/apiError';

type Ctx = { params: Promise<{ id: string }> };

export const dynamic = 'force-dynamic';

function jsonNoStore(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  try {
    const settings = withDefaults(await getGuildSettings(id));
    return jsonNoStore({ settings });
  } catch (e: unknown) {
    return apiFailure(e, 'settings get');
  }
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  // Escritura: Manage Guild se comprueba de nuevo con Discord (sin la caché de 10 min).
  const access = await assertGuildAccess(id, { revalidate: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const limited = writeRateLimit(access.user.id, id);
  if (limited) return limited;

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 100_000) return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const built = buildSettingsPatch(body);
  if ('error' in built) return NextResponse.json({ error: built.error }, { status: 400 });

  try {
    const settings = withDefaults(await patchGuildSettings(id, built.patch));
    return jsonNoStore({ settings, ok: true });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Request failed';
    console.error('settings patch', message);
    const safe = message.startsWith('No se guardó') || message.startsWith('No existe') ? message : 'Request failed';
    return NextResponse.json({ error: safe }, { status: 500 });
  }
}
