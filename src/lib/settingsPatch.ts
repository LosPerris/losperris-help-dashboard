import {
  BOOLEAN_SETTINGS,
  CHANNEL_SETTINGS,
  COLOR_SETTINGS,
  INTEGER_SETTINGS,
  LOG_TOGGLES,
  STRING_SETTINGS,
  TTS_VOICES,
} from './guildConfig';
import { isSnowflake } from './snowflake';

const ALLOWED = new Set<string>([
  ...BOOLEAN_SETTINGS,
  ...Object.keys(INTEGER_SETTINGS),
  ...CHANNEL_SETTINGS,
  ...STRING_SETTINGS,
  ...LOG_TOGGLES,
]);

const COLOR_SET = new Set<string>(COLOR_SETTINGS);
const CHANNEL_SET = new Set<string>(CHANNEL_SETTINGS);
const SNOWFLAKE_STRINGS = new Set([
  'verification_role',
  'verification_remove_role',
  'verification_message_id',
  'autorole_role',
]);
const VOICES = new Set<string>(TTS_VOICES.map((v) => v.id));

const MAX_KEYS = 80;

function textLimit(key: string) {
  if (key.endsWith('_title') || key.endsWith('_author_name')) return 256;
  if (key.endsWith('_desc') || key === 'auto_ban_public') return 4096;
  if (key.endsWith('_image_url')) return 500;
  if (/_footer$/.test(key)) return 2048;
  return 200;
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export function mergeSettings(current: Record<string, unknown>, patch: Record<string, unknown>) {
  const next = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === undefined) delete next[key];
    else next[key] = value;
  }
  return next;
}

export function buildSettingsPatch(
  body: Record<string, unknown>
): { patch: Record<string, unknown> } | { error: string } {
  const keys = Object.keys(body);
  if (keys.length > MAX_KEYS) return { error: 'Too many fields' };

  const patch: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(body)) {
    if (!ALLOWED.has(key)) continue;

    if (value === null || value === '' || value === 'default' || value === '-') {
      patch[key] = null;
      continue;
    }

    if ((BOOLEAN_SETTINGS as readonly string[]).includes(key) || (LOG_TOGGLES as readonly string[]).includes(key)) {
      patch[key] = Boolean(value);
      continue;
    }

    if (key in INTEGER_SETTINGS) {
      const def = INTEGER_SETTINGS[key];
      let num = typeof value === 'number' ? value : parseInt(String(value), 10);
      if (Number.isNaN(num)) return { error: `Invalid number for ${key}` };
      // Accept UI units (seconds/minutes) or already-ms values from the client.
      if (def.scale === 'seconds' && num > 0 && num < 1000) num = num * 1000;
      if (def.scale === 'minutes' && num > 0 && num < 1000) num = num * 60000;
      if (num < def.min || num > def.max) return { error: `${key} out of range` };
      patch[key] = num;
      continue;
    }

    if (key === 'guild_language') {
      if (value !== 'es' && value !== 'en') return { error: 'Language must be es or en' };
      patch[key] = value;
      continue;
    }

    if (key === 'command_prefix') {
      const prefix = String(value).trim();
      if (!prefix || prefix.length > 5 || /\s/.test(prefix)) return { error: 'Invalid prefix' };
      patch[key] = prefix;
      continue;
    }

    if (key === 'verification_provider') {
      if (value !== 'cloudflare' && value !== 'google') return { error: 'Invalid verification provider' };
      patch[key] = value;
      continue;
    }

    if (key === 'tts_default_voice') {
      if (typeof value !== 'string' || !VOICES.has(value)) return { error: 'Invalid voice' };
      patch[key] = value;
      continue;
    }

    if (COLOR_SET.has(key)) {
      const raw = String(value).trim().replace(/^#/, '');
      if (!/^[0-9a-fA-F]{6}$/.test(raw)) return { error: `Invalid color for ${key}` };
      patch[key] = `#${raw.toLowerCase()}`;
      continue;
    }

    if (typeof value !== 'string') return { error: `Invalid value for ${key}` };

    if (CHANNEL_SET.has(key) || SNOWFLAKE_STRINGS.has(key)) {
      if (!isSnowflake(value)) return { error: `Invalid id for ${key}` };
      patch[key] = value;
      continue;
    }

    if (key.endsWith('_image_url')) {
      const raw = value.trim();
      if (!isHttpUrl(raw) || raw.length > textLimit(key)) {
        return { error: 'El link de imagen no es válido (debe empezar con https://)' };
      }
      patch[key] = new URL(raw).href;
      continue;
    }

    const limit = textLimit(key);
    if (value.length > limit) return { error: `${key} is too long` };
    patch[key] = value;
  }

  return { patch };
}
