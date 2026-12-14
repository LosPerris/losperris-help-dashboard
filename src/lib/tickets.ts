import type { DiscordChannel, DiscordRole } from './discord';
import { isSnowflake } from './snowflake';

export const MAX_PANELS = 3;
export const MAX_PANEL_JSON = 8000;
export const DEFAULT_PANEL_COLOR = '#2ecc71';
export const TICKET_CREATE_BUTTON = 'ticket_create_btn';

/** `ticket_config_` es el formato antiguo del bot; solo se lee. */
const PANEL_PREFIXES = ['ticket_panel_', 'ticket_config_'] as const;

const TEXT_CHANNEL_TYPES = new Set([0, 5]);

export type PanelQuestionStyle = 'short' | 'paragraph';

export type PanelQuestion = {
  id: string;
  label: string;
  style: PanelQuestionStyle;
  required?: boolean;
};

export type PanelConfig = {
  rol_staff1?: string;
  rol_staff2?: string | null;
  canal_logs?: string | null;
  color_embed?: string;
  pedir_valoracion?: boolean;
  /** Generar transcript HTML propio al cerrar (default true). */
  transcript_enabled?: boolean;
  /** Enviar transcript al canal de logs (default true). */
  transcript_to_logs?: boolean;
  /** Enviar transcript por DM al dueño (default true). */
  transcript_dm_owner?: boolean;
  canal_panel_id?: string;
  canal_panel_nombre?: string;
  /** Aviso/cierre automático por inactividad (default false). */
  idle_enabled?: boolean;
  idle_warn_hours?: number;
  idle_close_hours?: number;
  /** Preguntas al abrir ticket (máx. 5). */
  questions?: PanelQuestion[];
};

export type TicketStats = {
  openCount: number;
  closedCount: number;
  avgClaimMs: number | null;
  avgCloseMs: number | null;
  avgRating: number | null;
};

export type Panel = { messageId: string; config: PanelConfig };

/** Ticket abierto (tabla `tickets` + claves del bot) o cerrado (`ticket_archives`). */
export type TicketSummary = {
  channelId: string;
  channelName: string | null;
  subject: string | null;
  ownerId: string;
  claimedById: string | null;
  status: 'open' | 'claimed' | 'paused' | 'closed';
  openTime: number | null;
  closeTime: number | null;
  closedById: string | null;
  closedByOwner: boolean;
  closeReason: string | null;
  rating: number | null;
  transcriptUrl?: string | null;
};

export type TicketPerson = { name: string; username: string; avatar: string | null };

export function panelKey(messageId: string) {
  return `ticket_panel_${messageId}`;
}

export function legacyPanelKey(messageId: string) {
  return `ticket_config_${messageId}`;
}

export function parsePanelConfig(value: unknown): PanelConfig | null {
  let raw: unknown = value;
  if (typeof value === 'string') {
    try {
      raw = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return raw as PanelConfig;
}

export function listPanels(settings: Record<string, unknown>): Panel[] {
  const panels: Panel[] = [];
  const seen = new Set<string>();

  for (const [key, value] of Object.entries(settings)) {
    const prefix = PANEL_PREFIXES.find((p) => key.startsWith(p));
    if (!prefix) continue;
    const messageId = key.slice(prefix.length);
    if (!isSnowflake(messageId) || seen.has(messageId)) continue;
    const config = parsePanelConfig(value);
    if (!config) continue;
    seen.add(messageId);
    panels.push({ messageId, config });
  }

  return panels.sort((a, b) => {
    const an = a.config.canal_panel_nombre || a.messageId;
    const bn = b.config.canal_panel_nombre || b.messageId;
    return an.localeCompare(bn);
  });
}

function optionalId(value: unknown): string | null {
  const s = typeof value === 'string' ? value.trim() : '';
  return s || null;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizePanelQuestions(input: unknown): PanelQuestion[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const out: PanelQuestion[] = [];
  for (const item of input) {
    if (out.length >= 5) break;
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const raw = item as Record<string, unknown>;
    const label = String(raw.label ?? '').trim();
    if (!label) continue;
    const idRaw = String(raw.id ?? '').trim();
    const id = idRaw || `q_${out.length + 1}`;
    const style: PanelQuestionStyle = raw.style === 'paragraph' ? 'paragraph' : 'short';
    out.push({ id, label: label.slice(0, 200), style, required: Boolean(raw.required) });
  }
  return out.length ? out : undefined;
}

export function normalizePanelConfig(
  input: Record<string, unknown>,
  channel?: { id: string; name: string }
): PanelConfig {
  const color = String(input.color_embed || DEFAULT_PANEL_COLOR).trim();
  const hex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(color) ? color : DEFAULT_PANEL_COLOR;
  const idle_warn_hours = clampInt(input.idle_warn_hours, 1, 168, 24);
  let idle_close_hours = clampInt(input.idle_close_hours, 1, 168, 48);
  if (idle_close_hours < idle_warn_hours) idle_close_hours = idle_warn_hours;
  const questions = normalizePanelQuestions(input.questions);
  return {
    rol_staff1: String(input.rol_staff1 || '').trim(),
    rol_staff2: optionalId(input.rol_staff2),
    canal_logs: optionalId(input.canal_logs),
    color_embed: hex,
    pedir_valoracion: Boolean(input.pedir_valoracion),
    transcript_enabled: input.transcript_enabled !== false,
    transcript_to_logs: input.transcript_to_logs !== false,
    transcript_dm_owner: input.transcript_dm_owner !== false,
    canal_panel_id: channel?.id || optionalId(input.canal_panel_id) || undefined,
    canal_panel_nombre: channel?.name || optionalId(input.canal_panel_nombre) || undefined,
    idle_enabled: Boolean(input.idle_enabled),
    idle_warn_hours,
    idle_close_hours,
    ...(questions ? { questions } : {}),
  };
}

/** Duración legible para métricas del listado de tickets (ms → h/min o días). */
export function formatTicketStatDuration(
  ms: number | null | undefined,
  t: (key: string, vars?: Record<string, string | number>) => string
): string {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return '—';
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h} h`;
  return t('tickets.days', { n: Math.floor(h / 24) });
}

/** Comprueba que roles y canal de logs existen en este servidor. */
export function validatePanelRefs(
  config: PanelConfig,
  roles: Pick<DiscordRole, 'id' | 'managed'>[],
  channels: Pick<DiscordChannel, 'id' | 'type'>[]
): string | null {
  const roleIds = new Set(roles.filter((r) => !r.managed).map((r) => r.id));
  if (!config.rol_staff1 || !isSnowflake(config.rol_staff1)) return 'Elige el rol staff 1';
  if (!roleIds.has(config.rol_staff1)) return 'El rol staff 1 no existe en el servidor';
  if (config.rol_staff2 && !roleIds.has(config.rol_staff2)) {
    return 'El rol staff 2 no existe en el servidor';
  }
  if (config.canal_logs) {
    const ok = channels.some((c) => c.id === config.canal_logs && TEXT_CHANNEL_TYPES.has(c.type));
    if (!ok) return 'El canal de logs no existe en el servidor';
  }
  return null;
}

export function findTextChannel<T extends Pick<DiscordChannel, 'id' | 'type'>>(
  channels: T[],
  channelId: string
): T | undefined {
  return channels.find((c) => c.id === channelId && TEXT_CHANNEL_TYPES.has(c.type));
}

export function messageHasTicketButton(msg: {
  components?: { components?: { custom_id?: string }[] }[];
}) {
  return (msg.components || []).some((row) =>
    (row.components || []).some((c) => c.custom_id === TICKET_CREATE_BUTTON)
  );
}

export function hexToDiscordColor(hex: string): number {
  const raw = hex.replace(/^#/, '');
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  const n = parseInt(full, 16);
  return Number.isFinite(n) ? n : 0x2ecc71;
}

/** Mismos textos que `commands.ticket_panel` en el bot (es/en). */
const PANEL_TEXT = {
  es: {
    title: '🎫 Sistema de Tickets',
    desc: (guild: string) =>
      `¡Bienvenido al panel de soporte de ${guild}!\n\nHaga clic en el botón a continuación si desea hablar con el equipo de soporte.`,
    button: '🎫 Crear Ticket',
  },
  en: {
    title: '🎫 Support System',
    desc: (guild: string) =>
      `Welcome to the **${guild}** support hub!\n\nIf you need assistance, simply click the button below to open a private ticket.`,
    button: '🎫 Open a Ticket',
  },
} as const;

export function buildPanelMessage(opts: {
  language: unknown;
  guildName: string;
  iconUrl: string | null;
  color: string;
}) {
  const text = opts.language === 'en' ? PANEL_TEXT.en : PANEL_TEXT.es;
  return {
    embeds: [
      {
        title: text.title,
        description: text.desc(opts.guildName),
        color: hexToDiscordColor(opts.color),
        footer: {
          text: opts.guildName,
          ...(opts.iconUrl ? { icon_url: opts.iconUrl } : {}),
        },
      },
    ],
    components: [
      {
        type: 1,
        components: [{ type: 2, style: 3, custom_id: TICKET_CREATE_BUTTON, label: text.button }],
      },
    ],
  };
}
