import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { writeRateLimit } from '@/lib/rateLimit';
import { getGuildSettings, patchGuildSettings } from '@/lib/supabase';
import { fetchGuildMemberProfile, removeGuildBan } from '@/lib/discord';
import { apiFailure } from '@/lib/apiError';
import { isSnowflake } from '@/lib/snowflake';

type Ctx = { params: Promise<{ id: string }> };

type Appeal = {
  id: string;
  userId: string;
  reason: string;
  at: number;
  status: 'pending' | 'approved' | 'denied';
};

function parseAppeals(settings: Record<string, unknown>): Appeal[] {
  const raw = settings.ban_appeals;
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (a): a is Appeal =>
      !!a &&
      typeof a === 'object' &&
      typeof (a as Appeal).id === 'string' &&
      typeof (a as Appeal).userId === 'string'
  );
}

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  try {
    const settings = await getGuildSettings(id);
    const appeals = parseAppeals(settings);
    const ids = [...new Set(appeals.map((a) => a.userId).filter(Boolean))].slice(0, 40);
    const people: Record<string, Awaited<ReturnType<typeof fetchGuildMemberProfile>>> = {};
    await Promise.all(
      ids.map(async (userId) => {
        people[userId] = await fetchGuildMemberProfile(id, userId);
      })
    );
    return NextResponse.json({ appeals, people }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e: unknown) {
    return apiFailure(e, 'appeals get');
  }
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id, { revalidate: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const limited = writeRateLimit(access.user.id, id);
  if (limited) return limited;

  let body: { id?: string; status?: string };
  try {
    body = (await req.json()) as { id?: string; status?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const appealId = body.id;
  const status = body.status;
  if (!appealId || (status !== 'approved' && status !== 'denied')) {
    return NextResponse.json({ error: 'Invalid appeal id or status' }, { status: 400 });
  }

  try {
    const settings = await getGuildSettings(id);
    const list = parseAppeals(settings);
    const idx = list.findIndex((a) => a.id === appealId);
    if (idx === -1) return NextResponse.json({ error: 'Appeal not found' }, { status: 404 });

    const appeal = list[idx];
    if (appeal.status !== 'pending') {
      return NextResponse.json({ error: 'Appeal already resolved' }, { status: 409 });
    }

    if (status === 'approved') {
      if (!isSnowflake(appeal.userId)) {
        return NextResponse.json({ error: 'Invalid user id on appeal' }, { status: 400 });
      }
      try {
        await removeGuildBan(id, appeal.userId, 'Ban appeal approved via dashboard');
      } catch (e: unknown) {
        console.error('appeal unban failed', e);
        return NextResponse.json({ error: 'Discord unban failed' }, { status: 502 });
      }
    }

    const next = [...list];
    next[idx] = { ...appeal, status };
    await patchGuildSettings(id, { ban_appeals: next });

    return NextResponse.json({ ok: true, appeals: next }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e: unknown) {
    return apiFailure(e, 'appeals patch');
  }
}