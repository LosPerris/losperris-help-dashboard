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

const userGuildsCache = new Map<string, CacheEntry<DiscordGuild[]>>();
let botGuildsCache: CacheEntry<{ id: string }[]> | null = null;
const botInGuildCache = new Map<string, CacheEntry<boolean>>();
const channelsCache = new Map<string, CacheEntry<DiscordChannel[]>>();
const rolesCache = new Map<string, CacheEntry<DiscordRole[]>>();

const USER_GUILDS_TTL = 3 * 60_000;
const BOT_GUILDS_TTL = 10 * 60_000;
const BOT_IN_GUILD_TTL = 10 * 60_000;
const CHANNELS_TTL = 5 * 60_000;

function getCached<T>(entry: CacheEntry<T> | null | undefined): T | null {
  if (!entry) return null;
  if (Date.now() > entry.expires) return null;
  return entry.value;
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
  const cached = getCached(userGuildsCache.get(accessToken));
  if (cached) return cached;
  const guilds = (await discordFetch('/users/@me/guilds', accessToken)) as DiscordGuild[];
  userGuildsCache.set(accessToken, { value: guilds, expires: Date.now() + USER_GUILDS_TTL });
  return guilds;
}

export async function fetchBotGuilds(): Promise<{ id: string }[]> {
  const cached = getCached(botGuildsCache);
  if (cached) return cached;
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) throw new DiscordApiError(500);
  const guilds = (await discordFetch('/users/@me/guilds', token, true)) as { id: string }[];
  botGuildsCache = { value: guilds, expires: Date.now() + BOT_GUILDS_TTL };
  return guilds;
}

/** Cheaper than listing all bot guilds: probe one guild. */
export async function isBotInGuild(guildId: string): Promise<boolean> {
  const cached = getCached(botInGuildCache.get(guildId));
  if (cached !== null) return cached;

  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) throw new DiscordApiError(500);

  try {
    await discordFetch(`/guilds/${guildId}?with_counts=false`, token, true);
    botInGuildCache.set(guildId, { value: true, expires: Date.now() + BOT_IN_GUILD_TTL });
    return true;
  } catch (e: unknown) {
    if (e instanceof DiscordApiError && (e.status === 404 || e.status === 403)) {
      botInGuildCache.set(guildId, { value: false, expires: Date.now() + BOT_IN_GUILD_TTL });
      return false;
    }
    throw e;
  }
}

export async function fetchGuildChannels(guildId: string): Promise<DiscordChannel[]> {
  const cached = getCached(channelsCache.get(guildId));
  if (cached) return cached;
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) throw new DiscordApiError(500);
  const channels = (await discordFetch(`/guilds/${guildId}/channels`, token, true)) as DiscordChannel[];
  channelsCache.set(guildId, { value: channels, expires: Date.now() + CHANNELS_TTL });
  return channels;
}

export async function fetchGuildRoles(guildId: string): Promise<DiscordRole[]> {
  const cached = getCached(rolesCache.get(guildId));
  if (cached) return cached;
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) throw new DiscordApiError(500);
  const roles = (await discordFetch(`/guilds/${guildId}/roles`, token, true)) as DiscordRole[];
  rolesCache.set(guildId, { value: roles, expires: Date.now() + CHANNELS_TTL });
  return roles;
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

export type DiscordInvite = {
  code: string;
  url: string;
  max_uses: number;
  max_age: number;
  uses: number;
  channel_id?: string;
};

/** Create a channel invite with the bot token (needs Create Instant Invite). */
export async function createChannelInvite(
  channelId: string,
  opts?: { maxUses?: number; maxAge?: number }
): Promise<DiscordInvite> {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) throw new DiscordApiError(500);
  const maxUses = opts?.maxUses ?? 1;
  const maxAge = opts?.maxAge ?? 86_400;
  const data = (await discordFetch(`/channels/${channelId}/invites`, token, true, 2, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      max_uses: maxUses,
      max_age: maxAge,
      unique: true,
      temporary: false,
    }),
  })) as { code: string; max_uses?: number; max_age?: number; uses?: number; channel?: { id?: string } };

  if (!data?.code) throw new DiscordApiError(502);
  return {
    code: data.code,
    url: `https://discord.gg/${data.code}`,
    max_uses: data.max_uses ?? maxUses,
    max_age: data.max_age ?? maxAge,
    uses: data.uses ?? 0,
    channel_id: data.channel?.id || channelId,
  };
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
