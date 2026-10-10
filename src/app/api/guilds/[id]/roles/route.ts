import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { fetchGuildRoles } from '@/lib/discord';
import { apiFailure } from '@/lib/apiError';
import { jsonPrivate } from '@/lib/httpCache';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  try {
    const roles = await fetchGuildRoles(id);
    const filtered = roles
      .filter((r) => r.name !== '@everyone')
      .sort((a, b) => b.position - a.position)
      .map((r) => ({ id: r.id, name: r.name, color: r.color, managed: r.managed }));
    return jsonPrivate({ roles: filtered }, 120);
  } catch (e: unknown) {
    return apiFailure(e, 'roles list');
  }
}
