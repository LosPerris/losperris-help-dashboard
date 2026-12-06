import { getIronSession, SessionOptions } from 'iron-session';
import { cookies } from 'next/headers';

export type SessionUser = {
  id: string;
  username: string;
  discriminator: string;
  avatar: string | null;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
};

export type SessionData = {
  user?: SessionUser;
  oauthState?: string;
  /** guildId -> epoch ms until which Manage Guild was rechecked */
  guildAccess?: Record<string, number>;
  /** Guilds where the bot was present on the last list; used to skip Discord probes */
  botGuildIds?: string[];
  botGuildIdsExpires?: number;
};

function requireSessionSecret() {
  const password = process.env.SESSION_SECRET ?? '';
  if (password.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters');
  }
  return password;
}

/** Lazy: no validar SESSION_SECRET al importar (rompe el build de Vercel). */
export function getSessionOptions(): SessionOptions {
  return {
    password: requireSessionSecret(),
    cookieName: 'lospherris_dashboard',
    cookieOptions: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24,
    },
  };
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), getSessionOptions());
}

export function randomState() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
