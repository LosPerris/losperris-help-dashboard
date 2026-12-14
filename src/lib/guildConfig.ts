/** Shared map of guild setting keys used by dashboard + documented for the bot. */

export const MESSAGE_STYLE_PREFIXES = [
  'warn',
  'ban',
  'ban_dm',
  'kick',
  'kick_dm',
  'timeout',
  'timeout_dm',
  'unwarn',
  'unwarn_dm',
  'unban',
  'auto_ban_dm',
  'auto_ban_public',
  'verification',
  'ticket_welcome',
  'ticket_claimed',
  'ticket_claimed_dm',
  'ticket_paused',
  'ticket_resumed',
  'ticket_closing',
] as const;

/** Avisos dentro del ticket con título, texto y color propios. */
const TICKET_NOTICE_PREFIXES = [
  'ticket_claimed',
  'ticket_claimed_dm',
  'ticket_paused',
  'ticket_resumed',
  'ticket_closing',
] as const;

export const MESSAGE_STYLE_BOOLEANS = MESSAGE_STYLE_PREFIXES.flatMap((p) => [
  `${p}_as_embed`,
  `${p}_thumbnail`,
  `${p}_footer_text`,
  `${p}_footer_icon`,
  `${p}_image`,
  `${p}_author`,
  `${p}_timestamp`,
]) as unknown as readonly string[];

/** http(s) o {{icon_*}}. Vacío = sin imagen. */
export const MESSAGE_STYLE_IMAGE_URLS = MESSAGE_STYLE_PREFIXES.map(
  (p) => `${p}_image_url`
) as unknown as readonly string[];

/** http(s) o {{icon_*}}. Vacío = sin miniatura. */
export const MESSAGE_STYLE_THUMBNAIL_URLS = MESSAGE_STYLE_PREFIXES.map(
  (p) => `${p}_thumbnail_url`
) as unknown as readonly string[];

/** Texto custom del footer. Vacío = default del bot. */
export const MESSAGE_STYLE_FOOTERS = MESSAGE_STYLE_PREFIXES.map(
  (p) => `${p}_footer`
) as unknown as readonly string[];

/** Nombre del autor. Vacío = sin autor. */
export const MESSAGE_STYLE_AUTHOR_NAMES = MESSAGE_STYLE_PREFIXES.map(
  (p) => `${p}_author_name`
) as unknown as readonly string[];

/** Link al hacer clic en el autor (http). */
export const MESSAGE_STYLE_AUTHOR_URLS = MESSAGE_STYLE_PREFIXES.map(
  (p) => `${p}_author_url`
) as unknown as readonly string[];

/** Icono del autor: http o {{icon_*}}. */
export const MESSAGE_STYLE_AUTHOR_ICON_URLS = MESSAGE_STYLE_PREFIXES.map(
  (p) => `${p}_author_icon_url`
) as unknown as readonly string[];

/** Icono del footer: http o {{icon_*}}. */
export const MESSAGE_STYLE_FOOTER_ICON_URLS = MESSAGE_STYLE_PREFIXES.map(
  (p) => `${p}_footer_icon_url`
) as unknown as readonly string[];

/** Valor de fecha: `{{timestamp}}` = hora de envío. Vacío = sin fecha. */
export const MESSAGE_STYLE_TIMESTAMP_VALUES = MESSAGE_STYLE_PREFIXES.map(
  (p) => `${p}_timestamp_value`
) as unknown as readonly string[];

export const BOOLEAN_SETTINGS = [
  'warn_public',
  'warn_dm',
  'warn_auto_ban',
  'ban_public',
  'ban_dm',
  'kick_public',
  'kick_dm',
  'timeout_public',
  'timeout_dm',
  'unwarn_public',
  'unwarn_dm',
  'unban_public',
  'applications_enabled',
  'mod_public_default',
  'antispam_enabled',
  'autorole_enabled',
  'autorole_skip_bots',
  'selfrole_enabled',
  'selfrole_exclusive',
  'suggestions_enabled',
  'raid_enabled',
  'raid_kick',
  'welcome_enabled',
  'welcome_dm',
  'welcome_as_embed',
  'goodbye_enabled',
  'goodbye_as_embed',
  'transcript_show_avatars',
  'transcript_show_timestamps',
  'transcript_show_ids',
  'transcript_show_embeds',
  'transcript_show_attachments',
  'transcript_show_reactions',
  'transcript_show_stats',
  'transcript_group_messages',
  'transcript_compact',
  'transcript_save_images',
  ...MESSAGE_STYLE_BOOLEANS,
] as const;

export const INTEGER_SETTINGS: Record<string, { min: number; max: number; default: number; scale?: 'seconds' | 'minutes' }> = {
  warn_auto_ban_threshold: { min: 1, max: 50, default: 3 },
  antispam_msg_limit: { min: 3, max: 20, default: 5 },
  antispam_window_ms: { min: 1000, max: 15000, default: 3000, scale: 'seconds' },
  antispam_warn_threshold: { min: 1, max: 10, default: 3 },
  antispam_mute_duration_ms: { min: 60000, max: 3600000, default: 300000, scale: 'minutes' },
  autorole_min_account_days: { min: 0, max: 365, default: 0 },
  autorole_delay_seconds: { min: 0, max: 600, default: 0 },
  raid_join_threshold: { min: 3, max: 50, default: 10 },
  raid_window_seconds: { min: 5, max: 120, default: 15, scale: 'seconds' },
  raid_lockdown_minutes: { min: 1, max: 1440, default: 10, scale: 'minutes' },
};

export const CHANNEL_SETTINGS = [
  'warn_channel',
  'mod_public_channel',
  'logs_channel',
  'modlogs_channel',
  'confessions_channel',
  'tts_text_channel',
  'tts_voice_channel',
  'temp_voice_trigger',
  'temp_voice_category',
  'verification_channel',
  'applications_channel',
  'welcome_channel',
  'goodbye_channel',
  'suggestions_channel',
  'selfrole_channel',
] as const;

export const COLOR_SETTINGS = [
  'transcript_accent',
  'warn_color',
  'ban_color',
  'ban_dm_color',
  'kick_color',
  'kick_dm_color',
  'timeout_color',
  'timeout_dm_color',
  'unwarn_color',
  'unwarn_dm_color',
  'unban_color',
  'auto_ban_dm_color',
  'auto_ban_public_color',
  'verification_color',
  'ticket_claimed_color',
  'ticket_claimed_dm_color',
  'ticket_paused_color',
  'ticket_resumed_color',
  'ticket_closing_color',
  'welcome_color',
  'goodbye_color',
] as const;

export const STRING_SETTINGS = [
  'guild_language',
  'command_prefix',
  'warn_title',
  'warn_desc',
  'ban_title',
  'ban_desc',
  'ban_dm_title',
  'ban_dm_desc',
  'kick_title',
  'kick_desc',
  'kick_dm_title',
  'kick_dm_desc',
  'timeout_title',
  'timeout_desc',
  'timeout_dm_title',
  'timeout_dm_desc',
  'unwarn_title',
  'unwarn_desc',
  'unwarn_dm_title',
  'unwarn_dm_desc',
  'unban_title',
  'unban_desc',
  'auto_ban_dm_title',
  'auto_ban_dm_desc',
  'auto_ban_public',
  'verification_title',
  'verification_desc',
  'welcome_title',
  'welcome_desc',
  'goodbye_title',
  'goodbye_desc',
  'ticket_welcome_title',
  'ticket_welcome_desc',
  ...TICKET_NOTICE_PREFIXES.flatMap((p) => [`${p}_title`, `${p}_desc`]),
  'verification_provider',
  'verification_role',
  'verification_remove_role',
  'verification_message_id',
  'autorole_role',
  'applications_role',
  'selfrole_panel_title',
  'selfrole_panel_desc',
  'raid_action',
  'tts_default_voice',
  /** Tema HTML de transcripts: dark | light | midnight | amoled (+ legacy discord/brand) */
  'transcript_theme',
  'transcript_density',
  'transcript_font',
  'transcript_footer',
  'transcript_title',
  ...COLOR_SETTINGS,
  ...MESSAGE_STYLE_IMAGE_URLS,
  ...MESSAGE_STYLE_THUMBNAIL_URLS,
  ...MESSAGE_STYLE_FOOTERS,
  ...MESSAGE_STYLE_FOOTER_ICON_URLS,
  ...MESSAGE_STYLE_TIMESTAMP_VALUES,
  ...MESSAGE_STYLE_AUTHOR_NAMES,
  ...MESSAGE_STYLE_AUTHOR_URLS,
  ...MESSAGE_STYLE_AUTHOR_ICON_URLS,
] as const;

export const TTS_VOICES = [
  { id: 'es-MX-DaliaNeural', label: 'Dalia', hint: 'México · mujer' },
  { id: 'es-MX-JorgeNeural', label: 'Jorge', hint: 'México · hombre' },
  { id: 'es-ES-ElviraNeural', label: 'Elvira', hint: 'España · mujer' },
  { id: 'es-ES-AlvaroNeural', label: 'Alvaro', hint: 'España · hombre' },
  { id: 'es-US-PalomaNeural', label: 'Paloma', hint: 'USA hispano · mujer' },
  { id: 'es-US-AlonsoNeural', label: 'Alonso', hint: 'USA hispano · hombre' },
] as const;

export const LOG_TOGGLES = [
  'logs_role_add',
  'logs_role_remove',
  'logs_message_delete',
  'logs_message_edit',
  'logs_voice_join',
  'logs_voice_leave',
] as const;

export const EMBED_COLOR_DEFAULTS: Record<string, string> = {
  warn_color: '#ffa500',
  ban_color: '#ff0000',
  ban_dm_color: '#ff0000',
  kick_color: '#ffa500',
  kick_dm_color: '#ff0000',
  timeout_color: '#ffa500',
  timeout_dm_color: '#ffa500',
  unwarn_color: '#00ff00',
  unwarn_dm_color: '#00ff00',
  unban_color: '#00ff00',
  auto_ban_dm_color: '#ff0000',
  auto_ban_public_color: '#ff0000',
  verification_color: '#57f287',
  ticket_claimed_color: '#ffa500',
  ticket_claimed_dm_color: '#ffa500',
  ticket_paused_color: '#b1443f',
  ticket_resumed_color: '#00ff00',
  ticket_closing_color: '#ff0000',
  welcome_color: '#57f287',
  goodbye_color: '#1abc9c',
};

export const EMBED_EDITOR_FIELDS = [
  {
    key: 'warn',
    stylePrefix: 'warn',
    titleKey: 'warn_title',
    descKey: 'warn_desc',
    colorKey: 'warn_color',
    label: 'Advertencia',
  },
  {
    key: 'ban',
    stylePrefix: 'ban',
    titleKey: 'ban_title',
    descKey: 'ban_desc',
    colorKey: 'ban_color',
    label: 'Ban (público)',
  },
  {
    key: 'ban_dm',
    stylePrefix: 'ban_dm',
    titleKey: 'ban_dm_title',
    descKey: 'ban_dm_desc',
    colorKey: 'ban_dm_color',
    label: 'Ban (DM)',
  },
  {
    key: 'kick',
    stylePrefix: 'kick',
    titleKey: 'kick_title',
    descKey: 'kick_desc',
    colorKey: 'kick_color',
    label: 'Kick (público)',
  },
  {
    key: 'kick_dm',
    stylePrefix: 'kick_dm',
    titleKey: 'kick_dm_title',
    descKey: 'kick_dm_desc',
    colorKey: 'kick_dm_color',
    label: 'Kick (DM)',
  },
  {
    key: 'timeout',
    stylePrefix: 'timeout',
    titleKey: 'timeout_title',
    descKey: 'timeout_desc',
    colorKey: 'timeout_color',
    label: 'Timeout (público)',
  },
  {
    key: 'timeout_dm',
    stylePrefix: 'timeout_dm',
    titleKey: 'timeout_dm_title',
    descKey: 'timeout_dm_desc',
    colorKey: 'timeout_dm_color',
    label: 'Timeout (DM)',
  },
  {
    key: 'unwarn',
    stylePrefix: 'unwarn',
    titleKey: 'unwarn_title',
    descKey: 'unwarn_desc',
    colorKey: 'unwarn_color',
    label: 'Unwarn (público)',
  },
  {
    key: 'unwarn_dm',
    stylePrefix: 'unwarn_dm',
    titleKey: 'unwarn_dm_title',
    descKey: 'unwarn_dm_desc',
    colorKey: 'unwarn_dm_color',
    label: 'Unwarn (DM)',
  },
  {
    key: 'unban',
    stylePrefix: 'unban',
    titleKey: 'unban_title',
    descKey: 'unban_desc',
    colorKey: 'unban_color',
    label: 'Unban',
  },
  {
    key: 'auto_ban',
    stylePrefix: 'auto_ban_dm',
    titleKey: 'auto_ban_dm_title',
    descKey: 'auto_ban_dm_desc',
    colorKey: 'auto_ban_dm_color',
    label: 'Auto-ban (DM)',
  },
  {
    key: 'auto_ban_public',
    stylePrefix: 'auto_ban_public',
    titleKey: '',
    descKey: 'auto_ban_public',
    colorKey: 'auto_ban_public_color',
    label: 'Auto-ban (público)',
    noTitle: true,
  },
  {
    key: 'verification',
    stylePrefix: 'verification',
    titleKey: 'verification_title',
    descKey: 'verification_desc',
    colorKey: 'verification_color',
    label: 'Verificación (panel)',
  },
  {
    key: 'ticket_welcome',
    stylePrefix: 'ticket_welcome',
    titleKey: 'ticket_welcome_title',
    descKey: 'ticket_welcome_desc',
    /** El color sale del panel de tickets. */
    colorKey: '',
    label: 'Ticket (bienvenida)',
  },
  {
    key: 'ticket_claimed',
    stylePrefix: 'ticket_claimed',
    titleKey: 'ticket_claimed_title',
    descKey: 'ticket_claimed_desc',
    colorKey: 'ticket_claimed_color',
    label: 'Ticket (reclamado)',
  },
  {
    key: 'ticket_claimed_dm',
    stylePrefix: 'ticket_claimed_dm',
    titleKey: 'ticket_claimed_dm_title',
    descKey: 'ticket_claimed_dm_desc',
    colorKey: 'ticket_claimed_dm_color',
    label: 'Ticket (reclamado, DM)',
  },
  {
    key: 'ticket_paused',
    stylePrefix: 'ticket_paused',
    titleKey: 'ticket_paused_title',
    descKey: 'ticket_paused_desc',
    colorKey: 'ticket_paused_color',
    label: 'Ticket (pausado)',
  },
  {
    key: 'ticket_resumed',
    stylePrefix: 'ticket_resumed',
    titleKey: 'ticket_resumed_title',
    descKey: 'ticket_resumed_desc',
    colorKey: 'ticket_resumed_color',
    label: 'Ticket (reanudado)',
  },
  {
    key: 'ticket_closing',
    stylePrefix: 'ticket_closing',
    titleKey: 'ticket_closing_title',
    descKey: 'ticket_closing_desc',
    colorKey: 'ticket_closing_color',
    label: 'Ticket (cierre)',
  },
] as const;

export const COLOR_PRESETS = [
  '#ff6b00',
  '#ffa500',
  '#ff0000',
  '#ed4245',
  '#f0b232',
  '#57f287',
  '#00ff00',
  '#5865f2',
  '#eb459e',
  '#1abc9c',
  '#9b59b6',
  '#ffffff',
];

export const DEFAULTS: Record<string, unknown> = {
  warn_public: false,
  warn_dm: true,
  warn_auto_ban: true,
  warn_auto_ban_threshold: 3,
  ban_public: true,
  ban_dm: false,
  kick_public: true,
  kick_dm: true,
  timeout_public: true,
  timeout_dm: true,
  unwarn_public: false,
  unwarn_dm: true,
  unban_public: false,
  mod_public_default: true,
  antispam_enabled: true,
  antispam_msg_limit: 5,
  antispam_window_ms: 3000,
  antispam_warn_threshold: 3,
  antispam_mute_duration_ms: 300000,
  guild_language: 'es',
  verification_provider: 'cloudflare',
  tts_default_voice: 'es-MX-DaliaNeural',
  transcript_theme: 'dark',
  transcript_accent: '#5865f2',
  transcript_density: 'comfortable',
  transcript_font: 'md',
  transcript_show_avatars: true,
  transcript_show_timestamps: true,
  transcript_show_ids: false,
  transcript_show_embeds: true,
  transcript_show_attachments: true,
  transcript_show_reactions: true,
  transcript_show_stats: true,
  transcript_group_messages: true,
  transcript_compact: false,
  transcript_save_images: false,
  transcript_footer: 'LosPerris Help · {number} mensaje{s}',
  transcript_title: '',
  welcome_enabled: false,
  welcome_dm: false,
  welcome_as_embed: true,
  goodbye_enabled: false,
  goodbye_as_embed: true,
  selfrole_enabled: false,
  selfrole_exclusive: false,
  selfrole_roles: [],
  suggestions_enabled: false,
  raid_enabled: false,
  raid_join_threshold: 10,
  raid_window_seconds: 15,
  raid_lockdown_minutes: 10,
  raid_action: 'lockdown',
  raid_kick: false,
  ...EMBED_COLOR_DEFAULTS,
  ...Object.fromEntries(
    MESSAGE_STYLE_BOOLEANS.map((k) => {
      if (k.endsWith('_image') || k.endsWith('_author')) return [k, false];
      if (k.endsWith('_timestamp')) return [k, k.startsWith('ticket_')];
      return [k, true];
    })
  ),
};

export function withDefaults(settings: Record<string, unknown>) {
  return { ...DEFAULTS, ...settings };
}

export function normalizeHex(value: string | null | undefined, fallback = '#ff6b00') {
  if (!value) return fallback;
  const hex = String(value).trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return fallback;
  return `#${hex.toLowerCase()}`;
}
