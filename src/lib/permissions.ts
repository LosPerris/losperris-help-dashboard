import { DiscordApiError, fetchUserGuilds, isBotInGuild, refreshDiscordToken } from './discord';
import { decideGuildAccess } from './guildAccess';
import { getSession } from './session';

const ACCESS_TTL_MS = 10 * 60_000;

export async function requireUser(existing?: Awaited<ReturnType<typeof getSession>>) {
  const session = existing ?? (await getSession());
  if (!session.user?.refreshToken) {
    if (session.user) await session.destroy();
    return null;
  }

  const user = session.user;
  if (!user.accessTokenExpiresAt || user.accessTokenExpiresAt - 60_000 <= Date.now()) {
    try {
      const next = await refreshDiscordToken(user.refreshToken);
      user.accessToken = next.accessToken;
      user.refreshToken = next.refreshToken;
      user.accessTokenExpiresAt = Date.now() + next.expiresIn * 1000;
      await session.save();
    } catch (e: unknown) {
      console.error('token refresh failed', e instanceof DiscordApiError ? e.status : 'error');
      await session.destroy();
      return null;
    }
  }

  return session.user;
}

/** Ensures logged-in user can manage the guild and the bot is present. */
export async function assertGuildAccess(guildId: string, opts?: { revalidate?: boolean }) {
  const session = await getSession();
  const user = await requireUser(session);
  if (!user) return { ok: false as const, status: 401, error: 'Unauthorized' };

  const until = session.guildAccess?.[guildId] ?? 0;
  if (!opts?.revalidate && until > Date.now()) {
    return { ok: true as const, user };
  }

  try {
    const botCached =
      session.botGuildIdsExpires &&
      session.botGuildIdsExpires > Date.now() &&
      Array.isArray(session.botGuildIds);

    const [userGuilds, botPresent] = await Promise.all([
      fetchUserGuilds(user.accessToken),
      botCached ? Promise.resolve(session.botGuildIds!.includes(guildId)) : isBotInGuild(guildId),
    ]);
    const guild = userGuilds.find((g) => g.id === guildId);
    const decision = decideGuildAccess({
      hasUser: true,
      botPresent,
      permissions: guild?.permissions ?? null,
    });
    if (!decision.ok) return { ...decision, ok: false as const };

    session.guildAccess = { ...(session.guildAccess || {}), [guildId]: Date.now() + ACCESS_TTL_MS };
    await session.save();
    return { ok: true as const, user, guild };
  } catch (e: unknown) {
    const status = e instanceof DiscordApiError ? e.status : 500;
    console.error('guild access check failed', status);
    if (status === 401) return { ok: false as const, status: 401, error: 'Unauthorized' };
    if (status === 429) return { ok: false as const, status: 429, error: 'Too many requests' };
    return { ok: false as const, status: 500, error: 'Request failed' };
  }
}
