const API = 'https://discord.com/api/v10';

export class DiscordApiError extends Error {
  status: number;
  constructor(status: number) {
    super(`Discord API ${status}`);
    this.status = status;
  }
}

export type DiscordGuild = {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
};

export type DiscordChannel = {
  id: string;
  name: string;
  type: number;
  parent_id?: string | null;
};

export type DiscordRole = {
  id: string;
  name: string;
  color: number;
  position: number;
  managed: boolean;
};

type CacheEntry<T> = { value: T; expires: number };

const USER_GUILDS_TTL = 3 * 60_000;
const BOT_GUILDS_TTL = 10 * 60_000;
const BOT_IN_GUILD_TTL = 10 * 60_000;
const CHANNELS_TTL = 5 * 60_000;
const MAX_CACHE_ENTRIES = 500;

function getCached<T>(entry: CacheEntry<T> | null | undefined): T | null {
  if (!entry) return null;
  if (Date.now() > entry.expires) return null;
  return entry.value;
}

/**
 * TTL cache that shares one in-flight request per key, so parallel API routes
 * on the same page load don't each hit Discord (and its rate limit).
 */
function createCache<T>(ttlMs: number) {
  const entries = new Map<string, CacheEntry<T>>();
  const inflight = new Map<string, Promise<T>>();

  function prune() {
    if (entries.size <= MAX_CACHE_ENTRIES) return;
    const now = Date.now();
    for (const [k, e] of entries) if (e.expires < now) entries.delete(k);
    while (entries.size > MAX_CACHE_ENTRIES) {
      const oldest = entries.keys().next().value;
      if (oldest === undefined) break;
      entries.delete(oldest);
    }
  }

  function set(key: string, value: T) {
    entries.set(key, { value, expires: Date.now() + ttlMs });
    prune();
  }

  async function get(key: string, load: () => Promise<T>): Promise<T> {
    const cached = getCached(entries.get(key));
    if (cached !== null) return cached;
    const pending = inflight.get(key);
    if (pending) return pending;
    const p = load()
      .then((value) => {
        set(key, value);
        return value;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, p);
    return p;
  }

  function invalidate(key: string) {
    entries.delete(key);
  }

  return { get, set, invalidate };
}

const userGuildsCache = createCache<DiscordGuild[]>(USER_GUILDS_TTL);
const botGuildsCache = createCache<{ id: string }[]>(BOT_GUILDS_TTL);
const botInGuildCache = createCache<boolean>(BOT_IN_GUILD_TTL);
const channelsCache = createCache<DiscordChannel[]>(CHANNELS_TTL);
const rolesCache = createCache<DiscordRole[]>(CHANNELS_TTL);

function botToken(): string {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) throw new DiscordApiError(500);
  return token;
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function discordFetch(
  path: string,
  token: string,
  isBot = false,
  retries = 2,
  init?: RequestInit
): Promise<unknown> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const headers = new Headers(init?.headers);
    headers.set('Authorization', isBot ? `Bot ${token}` : `Bearer ${token}`);
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
    });

    if (res.status === 429 && attempt < retries) {
      const body = (await res.json().catch(() => ({ retry_after: 1 }))) as { retry_after?: number };
      const waitMs = Math.ceil(Number(body.retry_after || 1) * 1000) + 100;
      await sleep(waitMs);
      continue;
    }

    if (!res.ok) {
      console.error('Discord request failed', res.status, path);
      throw new DiscordApiError(res.status);
    }

    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      console.error('Discord returned invalid JSON', path);
      throw new DiscordApiError(502);
    }
  }
  throw new DiscordApiError(429);
}

export async function refreshDiscordToken(refreshToken: string): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}> {
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new DiscordApiError(500);

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  const res = await fetch(`${API}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    cache: 'no-store',
  });

  if (!res.ok) {
    console.error('Discord token refresh failed', res.status);
    throw new DiscordApiError(res.status === 429 ? 429 : 401);
  }

  const data = await res.json();
  if (!data.access_token || !data.expires_in) throw new DiscordApiError(401);
  return {
    accessToken: data.access_token as string,
    refreshToken: (data.refresh_token as string) || refreshToken,
    expiresIn: Number(data.expires_in),
  };
}

export async function fetchUserGuilds(accessToken: string): Promise<DiscordGuild[]> {
  return userGuildsCache.get(
    accessToken,
    async () => (await discordFetch('/users/@me/guilds', accessToken)) as DiscordGuild[]
  );
}

export async function fetchBotGuilds(): Promise<{ id: string }[]> {
  return botGuildsCache.get(
    'bot',
    async () => (await discordFetch('/users/@me/guilds', botToken(), true)) as { id: string }[]
  );
}

/** Cheaper than listing all bot guilds: probe one guild. */
export async function isBotInGuild(guildId: string): Promise<boolean> {
  return botInGuildCache.get(guildId, async () => {
    try {
      await discordFetch(`/guilds/${guildId}?with_counts=false`, botToken(), true);
      return true;
    } catch (e: unknown) {
      if (e instanceof DiscordApiError && (e.status === 404 || e.status === 403)) return false;
      throw e;
    }
  });
}

export async function fetchGuildChannels(guildId: string): Promise<DiscordChannel[]> {
  return channelsCache.get(
    guildId,
    async () => (await discordFetch(`/guilds/${guildId}/channels`, botToken(), true)) as DiscordChannel[]
  );
}

export type DiscordMessageLite = {
  id: string;
  channel_id: string;
  content?: string;
  components?: { components?: { custom_id?: string; type?: number }[] }[];
};

/** Lee un mensaje concreto (p. ej. para vincular un panel de tickets). */
export async function fetchChannelMessage(
  channelId: string,
  messageId: string
): Promise<DiscordMessageLite> {
  const token = botToken();
  return (await discordFetch(
    `/channels/${channelId}/messages/${messageId}`,
    token,
    true
  )) as DiscordMessageLite;
}

export async function fetchGuildInfo(
  guildId: string
): Promise<{ id: string; name: string; icon: string | null }> {
  const token = botToken();
  const g = (await discordFetch(`/guilds/${guildId}?with_counts=false`, token, true)) as {
    id: string;
    name: string;
    icon: string | null;
  };
  return { id: g.id, name: g.name, icon: g.icon };
}

/** Envía un mensaje con el bot (embeds / components). */
export async function sendChannelMessage(
  channelId: string,
  body: Record<string, unknown>
): Promise<DiscordMessageLite> {
  const token = botToken();
  return (await discordFetch(`/channels/${channelId}/messages`, token, true, 2, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })) as DiscordMessageLite;
}

export async function deleteChannelMessage(channelId: string, messageId: string): Promise<void> {
  const token = botToken();
  await discordFetch(`/channels/${channelId}/messages/${messageId}`, token, true, 2, {
    method: 'DELETE',
  });
}

/** Borra un canal; si ya no existe (404) no es un error. */
export async function deleteGuildChannel(guildId: string, channelId: string): Promise<void> {
  try {
    await discordFetch(`/channels/${channelId}`, botToken(), true, 2, { method: 'DELETE' });
  } catch (e: unknown) {
    if (!(e instanceof DiscordApiError && e.status === 404)) throw e;
  } finally {
    channelsCache.invalidate(guildId);
  }
}

export async function fetchGuildRoles(guildId: string): Promise<DiscordRole[]> {
  return rolesCache.get(
    guildId,
    async () => (await discordFetch(`/guilds/${guildId}/roles`, botToken(), true)) as DiscordRole[]
  );
}

export type DiscordMemberProfile = {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
};

const memberCache = new Map<string, CacheEntry<DiscordMemberProfile | null>>();

export async function fetchGuildMemberProfile(
  guildId: string,
  userId: string
): Promise<DiscordMemberProfile | null> {
  const key = `${guildId}:${userId}`;
  const cached = memberCache.get(key);
  if (cached && Date.now() <= cached.expires) return cached.value;

  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return null;

  try {
    const member = (await discordFetch(`/guilds/${guildId}/members/${userId}`, token, true)) as {
      nick?: string | null;
      user?: { id: string; username: string; global_name?: string | null; avatar?: string | null };
    };
    const user = member.user;
    if (!user) return null;
    const profile: DiscordMemberProfile = {
      id: user.id,
      username: user.username,
      name: member.nick || user.global_name || user.username,
      avatar: userAvatarUrl({ id: user.id, avatar: user.avatar || null }),
    };
    memberCache.set(key, { value: profile, expires: Date.now() + CHANNELS_TTL });
    return profile;
  } catch {
    memberCache.set(key, { value: null, expires: Date.now() + 60_000 });
    return null;
  }
}

/** Returns ban row or null if the user is not banned. */
export async function fetchGuildBan(
  guildId: string,
  userId: string
): Promise<{ user?: { id: string; username?: string }; reason?: string | null } | null> {
  try {
    return (await discordFetch(
      `/guilds/${guildId}/bans/${userId}`,
      botToken(),
      true
    )) as { user?: { id: string; username?: string }; reason?: string | null };
  } catch (e: unknown) {
    if (e instanceof DiscordApiError && e.status === 404) return null;
    throw e;
  }
}

export async function removeGuildBan(guildId: string, userId: string, reason?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (reason) headers['X-Audit-Log-Reason'] = encodeURIComponent(reason.slice(0, 512));
  await discordFetch(`/guilds/${guildId}/bans/${userId}`, botToken(), true, 2, {
    method: 'DELETE',
    headers,
  });
}

export function hasManageGuild(permissions: string): boolean {
  try {
    const perms = BigInt(permissions);
    const MANAGE_GUILD = BigInt(0x20);
    const ADMINISTRATOR = BigInt(0x8);
    return (perms & ADMINISTRATOR) === ADMINISTRATOR || (perms & MANAGE_GUILD) === MANAGE_GUILD;
  } catch {
    return false;
  }
}

export function guildIconUrl(guild: { id: string; icon: string | null }, size = 128) {
  if (!guild.icon) return null;
  return `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=${size}`;
}

export function userAvatarUrl(user: { id: string; avatar: string | null; discriminator?: string }, size = 128) {
  if (user.avatar) {
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=${size}`;
  }
  const idx =
    user.discriminator && user.discriminator !== '0'
      ? Number(user.discriminator) % 5
      : Number(BigInt(user.id) >> BigInt(22)) % 6;
  return `https://cdn.discordapp.com/embed/avatars/${idx}.png`;
}
