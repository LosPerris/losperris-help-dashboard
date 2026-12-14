import {
  EMBED_EDITOR_FIELDS,
  BOOLEAN_SETTINGS,
  CHANNEL_SETTINGS,
  COLOR_SETTINGS,
  INTEGER_SETTINGS,
  LOG_TOGGLES,
  STRING_SETTINGS,
  TTS_VOICES,
} from './guildConfig';
import { isSnowflake } from './snowflake';
import { ICON_VAR_KEYS, isHttpUrl } from '@/lib/messageVars';

const ALLOWED = new Set<string>([
  ...BOOLEAN_SETTINGS,
  ...Object.keys(INTEGER_SETTINGS),
  ...CHANNEL_SETTINGS,
  ...STRING_SETTINGS,
  ...LOG_TOGGLES,
  'selfrole_roles',
]);

const COLOR_SET = new Set<string>(COLOR_SETTINGS);
const CHANNEL_SET = new Set<string>(CHANNEL_SETTINGS);
const SNOWFLAKE_STRINGS = new Set([
  'verification_role',
  'verification_remove_role',
  'verification_message_id',
  'autorole_role',
  'applications_role',
]);
const VOICES = new Set<string>(TTS_VOICES.map((v) => v.id));

const MAX_KEYS = 80;

/**
 * Campos de contenido de los mensajes del bot. Aquí "" NO significa "por defecto":
 * se guarda tal cual y el bot no envía nada en ese campo. `null` = volver al valor por defecto.
 */
const CONTENT_SUFFIXES = ['_footer', '_author_name', '_image_url', '_thumbnail_url', '_author_icon_url', '_footer_icon_url'];
const CONTENT_KEYS = new Set<string>(
  EMBED_EDITOR_FIELDS.flatMap((f) => {
    const keys: string[] = [f.descKey, ...CONTENT_SUFFIXES.map((s) => `${f.stylePrefix}${s}`)];
    if ('titleKey' in f && f.titleKey) keys.push(f.titleKey);
    return keys;
  })
);

function textLimit(key: string) {
  if (key.endsWith('_title') || key.endsWith('_author_name')) return 256;
  if (key.endsWith('_desc') || key === 'auto_ban_public') return 4096;
  if (
    key.endsWith('_image_url') ||
    key.endsWith('_thumbnail_url') ||
    key.endsWith('_author_icon_url') ||
    key.endsWith('_footer_icon_url') ||
    key.endsWith('_author_url') ||
    key.endsWith('_timestamp_value')
  )
    return 500;
  if (/_footer$/.test(key)) return 2048;
  return 200;
}

const ICON_TOKEN = new RegExp(`^\\{\\{(${ICON_VAR_KEYS.join('|')})\\}\\}$`);

/** Al guardar solo se aceptan enlaces https (nada de http:, javascript:, data:…). */
function isHttpsUrl(raw: string) {
  return isHttpUrl(raw) && new URL(raw.trim()).protocol === 'https:';
}

function isMediaUrlValue(raw: string) {
  const t = raw.trim();
  if (isHttpsUrl(t)) return true;
  return ICON_TOKEN.test(t);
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

    if (typeof value === 'string' && !value.trim() && CONTENT_KEYS.has(key)) {
      patch[key] = '';
      continue;
    }

    if (value === null || value === '' || value === 'default' || value === '-') {
      patch[key] = null;
      continue;
    }

    if ((BOOLEAN_SETTINGS as readonly string[]).includes(key) || (LOG_TOGGLES as readonly string[]).includes(key)) {
      // "false"/"0" en texto no deben guardarse como true.
      patch[key] = typeof value === 'string' ? value === 'true' || value === '1' : Boolean(value);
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

    if (key === 'raid_action') {
      if (value !== 'lockdown' && value !== 'alert') return { error: 'Invalid raid action' };
      patch[key] = value;
      continue;
    }

    if (key === 'selfrole_roles') {
      let list: unknown = value;
      if (typeof value === 'string') {
        try {
          list = JSON.parse(value);
        } catch {
          return { error: 'Invalid selfrole_roles JSON' };
        }
      }
      if (!Array.isArray(list)) return { error: 'selfrole_roles must be an array' };
      if (list.length > 25) return { error: 'Max 25 self roles' };
      const cleaned: { id: string; label: string; emoji?: string }[] = [];
      for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        const id = String((item as { id?: string }).id || '').trim();
        const label = String((item as { label?: string }).label || '').trim();
        if (!/^\d{17,20}$/.test(id) || !label) continue;
        const emoji = String((item as { emoji?: string }).emoji || '').trim();
        cleaned.push({ id, label: label.slice(0, 80), ...(emoji ? { emoji: emoji.slice(0, 32) } : {}) });
      }
      patch[key] = cleaned;
      continue;
    }

    if (key === 'transcript_theme') {
      const allowed = new Set(['dark', 'light', 'midnight', 'amoled', 'discord', 'brand']);
      if (typeof value !== 'string' || !allowed.has(value)) {
        return { error: 'Tema de transcript inválido' };
      }
      // Normalizar legacy
      patch[key] = value === 'discord' ? 'dark' : value === 'brand' ? 'midnight' : value;
      continue;
    }

    if (key === 'transcript_density') {
      if (value !== 'compact' && value !== 'comfortable' && value !== 'spacious') {
        return { error: 'Espaciado de transcript inválido' };
      }
      patch[key] = value;
      continue;
    }

    if (key === 'transcript_font') {
      if (value !== 'sm' && value !== 'md' && value !== 'lg') {
        return { error: 'Tamaño de texto inválido' };
      }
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

    if (key.endsWith('_author_url')) {
      const raw = value.trim();
      if (!isHttpsUrl(raw) || raw.length > textLimit(key)) {
        return { error: 'La URL del autor debe ser https://…' };
      }
      patch[key] = new URL(raw).href;
      continue;
    }

    if (key.endsWith('_timestamp_value')) {
      const raw = value.trim();
      if (raw.length > textLimit(key)) return { error: `${key} is too long` };
      // Tolerante: {{timestamp}} / {{now}} / {{fecha}} / ISO. Un valor a medias no bloquea el guardado:
      // el bot lo trata como "hora de envío" y el editor muestra el aviso en el campo.
      patch[key] = raw;
      continue;
    }

    if (
      key.endsWith('_image_url') ||
      key.endsWith('_thumbnail_url') ||
      key.endsWith('_author_icon_url') ||
      key.endsWith('_footer_icon_url')
    ) {
      const raw = value.trim();
      if (!isMediaUrlValue(raw) || raw.length > textLimit(key)) {
        return { error: 'URL no válida: usa un enlace https://… o una variable de imagen ({{icon_server}}, {{icon_banner}}…)' };
      }
      patch[key] = isHttpsUrl(raw) ? new URL(raw).href : raw;
      continue;
    }

    const limit = textLimit(key);
    if (value.length > limit) return { error: `${key} is too long` };
    patch[key] = value;
  }

  return { patch };
}
