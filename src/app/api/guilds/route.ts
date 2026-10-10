import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/permissions';
import { DiscordApiError, fetchBotGuilds, fetchUserGuilds, guildIconUrl, hasManageGuild, isBotInGuild } from '@/lib/discord';
import { apiFailure } from '@/lib/apiError';
import { getSession } from '@/lib/session';
import { jsonPrivate } from '@/lib/httpCache';

function roleLabel(permissions: string, owner: boolean) {
  if (owner) return 'Dueño/a';
  try {
    const perms = BigInt(permissions);
    if ((perms & BigInt(0x8)) === BigInt(0x8)) return 'Admin';
    if ((perms & BigInt(0x20)) === BigInt(0x20)) return 'Gestor/a';
  } catch {
    /* ignore */
  }
  return 'Miembro';
}

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      out[index] = await fn(items[index]);
    }
  }
  const workers = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return out;
}

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const userGuilds = await fetchUserGuilds(user.accessToken);
    const manageable = userGuilds.filter((g) => hasManageGuild(g.permissions));

    let botIds: Set<string> | null = null;
    try {
      const botGuilds = await fetchBotGuilds();
      botIds = new Set(botGuilds.map((g) => g.id));
    } catch (e: unknown) {
      console.error('bot guild list failed', e instanceof DiscordApiError ? e.status : 'error');
    }

    const present = new Map<string, boolean>();
    if (botIds) {
      for (const g of manageable) present.set(g.id, botIds.has(g.id));
    } else if (manageable.length) {
      const flags = await mapPool(manageable, 5, (g) => isBotInGuild(g.id).catch(() => false));
      manageable.forEach((g, i) => present.set(g.id, flags[i]));
    }

    const guilds = manageable
      .filter((g) => present.get(g.id))
      .map((g) => ({
        id: g.id,
        name: g.name,
        icon: g.icon,
        iconUrl: guildIconUrl(g, 256),
        owner: g.owner,
        role: roleLabel(g.permissions, g.owner),
        botPresent: true,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const session = await getSession();
    session.botGuildIds = guilds.map((g) => g.id);
    session.botGuildIdsExpires = Date.now() + 10 * 60_000;
    await session.save();

    return jsonPrivate({ guilds }, 60);
  } catch (e: unknown) {
    return apiFailure(e, 'guild list');
  }
}
