/** Catálogo de variables `{{clave}}` para el editor y la vista previa. */

export type VarSectionId =
  | 'all'
  | 'people'
  | 'moderation'
  | 'tickets'
  | 'time'
  | 'images';

export type VarSubsectionId =
  | 'user'
  | 'staff'
  | 'server'
  | 'action'
  | 'warns'
  | 'content'
  | 'message'
  | 'moderation'
  | 'tickets'
  | 'icons';

export type MessageVar = {
  key: string;
  token: string;
  label: string;
  description: string;
  section: Exclude<VarSectionId, 'all'>;
  subsection: VarSubsectionId;
  sample?: string;
  /** text = título/descripción/footer/autor; icon = campos de imagen/icono; date = campo Fecha. */
  kind?: VarKind;
};

export type VarKind = 'text' | 'icon' | 'date';

export type VarSubsectionDef = { id: VarSubsectionId; label: string };

export type VarSectionDef = {
  id: VarSectionId;
  label: string;
  subsections?: VarSubsectionDef[];
};

export const VAR_SECTIONS: VarSectionDef[] = [
  { id: 'all', label: 'Todas' },
  {
    id: 'people',
    label: 'Personas',
    subsections: [
      { id: 'user', label: 'Usuario' },
      { id: 'staff', label: 'Staff' },
      { id: 'server', label: 'Servidor' },
    ],
  },
  {
    id: 'moderation',
    label: 'Moderación',
    subsections: [
      { id: 'action', label: 'Acción' },
      { id: 'warns', label: 'Advertencias' },
    ],
  },
  {
    id: 'tickets',
    label: 'Tickets',
    subsections: [{ id: 'content', label: 'Contenido' }],
  },
  {
    id: 'time',
    label: 'Tiempo',
    subsections: [
      { id: 'message', label: 'Mensaje' },
      { id: 'moderation', label: 'Moderación' },
      { id: 'tickets', label: 'Tickets' },
    ],
  },
  {
    id: 'images',
    label: 'Imágenes',
    subsections: [{ id: 'icons', label: 'Iconos' }],
  },
];

export const MESSAGE_VARS: MessageVar[] = [
  {
    key: 'user',
    token: '{{user}}',
    label: 'Usuario',
    description: 'Mención de la persona afectada por la acción.',
    section: 'people',
    subsection: 'user',
    sample: '@Usuario',
  },
  {
    key: 'userId',
    token: '{{userId}}',
    label: 'ID de usuario',
    description: 'Identificador numérico de Discord del usuario.',
    section: 'people',
    subsection: 'user',
    sample: '123456789012345678',
  },
  {
    key: 'guild',
    token: '{{guild}}',
    label: 'Servidor',
    description: 'Nombre del servidor donde ocurre la acción.',
    section: 'people',
    subsection: 'server',
  },
  {
    key: 'moderator',
    token: '{{moderator}}',
    label: 'Moderador',
    description: 'Quién ejecutó el comando (nombre de usuario, sin mención).',
    section: 'people',
    subsection: 'staff',
    sample: 'Moderador#0001',
  },
  {
    key: 'mod',
    token: '{{mod}}',
    label: 'Moderador (corto)',
    description: 'Igual que moderator; útil en pies de mensaje.',
    section: 'people',
    subsection: 'staff',
    sample: 'Moderador#0001',
  },
  {
    key: 'staff',
    token: '{{staff}}',
    label: 'Staff',
    description: 'Mención del staff que reclamó / pausó / reanudó / cerró el ticket.',
    section: 'people',
    subsection: 'staff',
    sample: '@Staff',
  },
  {
    key: 'user_name',
    token: '{{user_name}}',
    label: 'Nombre del usuario',
    description: 'Nombre visible (sin mención) de la persona afectada / dueño del ticket.',
    section: 'people',
    subsection: 'user',
    sample: 'Usuario',
  },
  {
    key: 'user_tag',
    token: '{{user_tag}}',
    label: 'Tag del usuario',
    description: 'Nombre de usuario de Discord (usuario o usuario#0000).',
    section: 'people',
    subsection: 'user',
    sample: 'usuario',
  },
  {
    key: 'user_id',
    token: '{{user_id}}',
    label: 'ID de usuario',
    description: 'Igual que {{userId}}.',
    section: 'people',
    subsection: 'user',
    sample: '123456789012345678',
  },
  {
    key: 'moderator_mention',
    token: '{{moderator_mention}}',
    label: 'Moderador (mención)',
    description: 'Mención del moderador que ejecutó el comando.',
    section: 'people',
    subsection: 'staff',
    sample: '@Moderador',
  },
  {
    key: 'moderator_name',
    token: '{{moderator_name}}',
    label: 'Nombre del moderador',
    description: 'Nombre visible del moderador.',
    section: 'people',
    subsection: 'staff',
    sample: 'Moderador',
  },
  {
    key: 'moderator_tag',
    token: '{{moderator_tag}}',
    label: 'Tag del moderador',
    description: 'Nombre de usuario del moderador.',
    section: 'people',
    subsection: 'staff',
    sample: 'Moderador#0001',
  },
  {
    key: 'moderator_id',
    token: '{{moderator_id}}',
    label: 'ID del moderador',
    description: 'ID de Discord del moderador.',
    section: 'people',
    subsection: 'staff',
    sample: '987654321098765432',
  },
  {
    key: 'staff_name',
    token: '{{staff_name}}',
    label: 'Nombre del staff',
    description: 'Nombre visible del staff que reclamó / pausó / cerró.',
    section: 'people',
    subsection: 'staff',
    sample: 'Staff',
  },
  {
    key: 'staff_tag',
    token: '{{staff_tag}}',
    label: 'Tag del staff',
    description: 'Nombre de usuario del staff.',
    section: 'people',
    subsection: 'staff',
    sample: 'staff',
  },
  {
    key: 'staff_id',
    token: '{{staff_id}}',
    label: 'ID del staff',
    description: 'ID de Discord del staff.',
    section: 'people',
    subsection: 'staff',
    sample: '876543210987654321',
  },
  {
    key: 'claimer',
    token: '{{claimer}}',
    label: 'Quien reclamó',
    description: 'Mención del staff que reclamó el ticket (igual que {{staff}}).',
    section: 'people',
    subsection: 'staff',
    sample: '@Staff',
  },
  {
    key: 'claimer_name',
    token: '{{claimer_name}}',
    label: 'Nombre de quien reclamó',
    description: 'Nombre visible del staff que reclamó.',
    section: 'people',
    subsection: 'staff',
    sample: 'Staff',
  },
  {
    key: 'member',
    token: '{{member}}',
    label: 'Staff (antiguo)',
    description: 'Alias antiguo de {{staff}}.',
    section: 'people',
    subsection: 'staff',
    sample: '@Staff',
  },
  {
    key: 'staff_role',
    token: '{{staff_role}}',
    label: 'Rol de staff',
    description: 'Mención del rol de staff configurado en el panel de tickets.',
    section: 'people',
    subsection: 'staff',
    sample: '@Soporte',
  },
  {
    key: 'staff_role_name',
    token: '{{staff_role_name}}',
    label: 'Nombre del rol de staff',
    description: 'Nombre del rol de staff (sin mención).',
    section: 'people',
    subsection: 'staff',
    sample: 'Soporte',
  },
  {
    key: 'guild_id',
    token: '{{guild_id}}',
    label: 'ID del servidor',
    description: 'ID de Discord del servidor.',
    section: 'people',
    subsection: 'server',
    sample: '112233445566778899',
  },
  {
    key: 'remaining',
    token: '{{remaining}}',
    label: 'Advertencias restantes',
    description: 'Advertencias que le quedan tras quitar.',
    section: 'moderation',
    subsection: 'warns',
    sample: '0',
  },
  {
    key: 'channel',
    token: '{{channel}}',
    label: 'Canal del ticket',
    description: 'Mención del canal del ticket.',
    section: 'tickets',
    subsection: 'content',
    sample: '#ticket-usuario',
  },
  {
    key: 'ticket',
    token: '{{ticket}}',
    label: 'Nombre del ticket',
    description: 'Nombre del canal del ticket.',
    section: 'tickets',
    subsection: 'content',
    sample: 'ticket-usuario',
  },
  {
    key: 'ticket_id',
    token: '{{ticket_id}}',
    label: 'ID del ticket',
    description: 'ID del canal del ticket.',
    section: 'tickets',
    subsection: 'content',
    sample: '223344556677889900',
  },
  {
    key: 'reason',
    token: '{{reason}}',
    label: 'Motivo',
    description: 'Razón escrita al advertir, banear, expulsar, etc.',
    section: 'moderation',
    subsection: 'action',
    sample: 'Spam en varios canales',
  },
  {
    key: 'count',
    token: '{{count}}',
    label: 'Cantidad',
    description: 'Número de advertencias (o las que se quitan).',
    section: 'moderation',
    subsection: 'warns',
    sample: '1',
  },
  {
    key: 'threshold',
    token: '{{threshold}}',
    label: 'Umbral',
    description: 'Límite de advertencias para el ban automático.',
    section: 'moderation',
    subsection: 'warns',
    sample: '3',
  },
  {
    key: 'asunto',
    token: '{{asunto}}',
    label: 'Asunto',
    description: 'Título que el usuario puso al abrir el ticket.',
    section: 'tickets',
    subsection: 'content',
    sample: 'Problema con un rol',
  },
  {
    key: 'descripcion',
    token: '{{descripcion}}',
    label: 'Descripción',
    description: 'Texto largo que escribió al abrir el ticket.',
    section: 'tickets',
    subsection: 'content',
    sample: 'No me aparece el rol después de verificarme.',
  },
  {
    key: 'timestamp',
    token: '{{timestamp}}',
    label: 'Fecha del mensaje',
    description: 'Solo en el campo Fecha: hora de envío del mensaje. Vacío = sin fecha.',
    section: 'time',
    subsection: 'message',
    sample: 'Hoy a las 12:00',
  },
  {
    key: 'duration',
    token: '{{duration}}',
    label: 'Duración',
    description: 'Tiempo del timeout (por ejemplo 10m).',
    section: 'time',
    subsection: 'moderation',
    sample: '10 minutos',
  },
  {
    key: 'icon_server',
    token: '{{icon_server}}',
    label: 'Icono del servidor',
    description: 'URL del icono del servidor (miniatura o imagen).',
    section: 'images',
    subsection: 'icons',
  },
  {
    key: 'icon_user',
    token: '{{icon_user}}',
    label: 'Avatar del usuario',
    description: 'URL del avatar de la persona afectada.',
    section: 'images',
    subsection: 'icons',
  },
  {
    key: 'icon_moderator',
    token: '{{icon_moderator}}',
    label: 'Avatar del moderador',
    description: 'URL del avatar de quien ejecutó la acción.',
    section: 'images',
    subsection: 'icons',
  },
  {
    key: 'icon_staff',
    token: '{{icon_staff}}',
    label: 'Avatar del staff',
    description: 'URL del avatar del staff que reclamó / pausó / cerró.',
    section: 'images',
    subsection: 'icons',
  },
  {
    key: 'icon_claimer',
    token: '{{icon_claimer}}',
    label: 'Avatar de quien reclamó',
    description: 'Igual que {{icon_staff}}.',
    section: 'images',
    subsection: 'icons',
  },
  {
    key: 'icon_staff_role',
    token: '{{icon_staff_role}}',
    label: 'Icono del rol de staff',
    description: 'URL del icono del rol de staff (si el rol tiene icono).',
    section: 'images',
    subsection: 'icons',
  },
  {
    key: 'icon_banner',
    token: '{{icon_banner}}',
    label: 'Banner por defecto',
    description: 'El banner del bot (back.png). Es el que usa como imagen si no pones ninguna.',
    section: 'images',
    subsection: 'icons',
  },
  {
    key: 'icon_trophy',
    token: '{{icon_trophy}}',
    label: 'Trofeo',
    description: 'Icono de trofeo del bot (el de los sorteos terminados).',
    section: 'images',
    subsection: 'icons',
  },
  {
    key: 'icon_gift',
    token: '{{icon_gift}}',
    label: 'Regalo',
    description: 'Icono de regalo del bot (el de los sorteos).',
    section: 'images',
    subsection: 'icons',
  },
  {
    key: 'icon_default_avatar',
    token: '{{icon_default_avatar}}',
    label: 'Avatar por defecto',
    description: 'Avatar gris por defecto de Discord.',
    section: 'images',
    subsection: 'icons',
  },
];

const BY_KEY = Object.fromEntries(MESSAGE_VARS.map((v) => [v.key, v]));

export function contextVarKeys(vars: string): Set<string> {
  return new Set([...(vars.match(/\{\{(\w+)\}\}/g) || [])].map((t) => t.replace(/[{}]/g, '')));
}

export function getMessageVar(key: string): MessageVar | undefined {
  return BY_KEY[key];
}

export function sampleVarMap(guildName: string): Record<string, string> {
  const map: Record<string, string> = { guild: guildName };
  for (const v of MESSAGE_VARS) {
    if (v.sample) map[v.key] = v.sample;
  }
  return map;
}

export type IconUrlMap = {
  icon_server?: string | null;
  icon_user?: string | null;
  icon_moderator?: string | null;
  [key: string]: string | null | undefined;
};

export function isHttpUrl(raw: string): boolean {
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Imágenes por defecto del bot: valen en cualquier mensaje.
 * Mantener en sync con el bot (`BUILTIN_ICON_URLS` en Help/utils/embedStyle.ts).
 */
export const BUILTIN_ICON_URLS: Record<string, string> = {
  icon_banner: 'https://helpbot.losperris.dev/back.png',
  icon_trophy: 'https://cdn-icons-png.flaticon.com/512/744/744922.png',
  icon_gift: 'https://cdn-icons-png.flaticon.com/512/4213/4213958.png',
  icon_default_avatar: 'https://cdn.discordapp.com/embed/avatars/0.png',
};
const BUILTIN_ICONS = Object.keys(BUILTIN_ICON_URLS);

/** Resuelve thumbnail/imagen: {{icon_*}} o http(s). */
export function resolveMediaUrl(raw: string, icons: IconUrlMap = {}): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const filled = trimmed.replace(/\{\{(\w+)\}\}/g, (_m, key: string) => {
    if (key === 'icon_mod') return icons.icon_moderator || '';
    if (key.startsWith('icon_')) return icons[key] || BUILTIN_ICON_URLS[key] || '';
    return `{{${key}}}`;
  });
  const out = filled.trim();
  return out && isHttpUrl(out) ? out : null;
}

/* ------------------------------------------------------------------ */
/* Variables por tipo de mensaje: EXACTAMENTE las que rellena el bot   */
/* (Help: utils/messageContext.ts → moderationContext / ticketContext /  */
/* verificationContext). Si cambias una, cambia la otra.               */
/* ------------------------------------------------------------------ */

const MOD_TEXT = [
  'user', 'user_name', 'user_tag', 'user_id', 'userId',
  'moderator', 'mod', 'moderator_mention', 'moderator_name', 'moderator_tag', 'moderator_id',
  'guild', 'guild_id',
];
const MOD_ICONS = ['icon_server', 'icon_user', 'icon_moderator', ...BUILTIN_ICONS];
const TICKET_TEXT = [
  'user', 'user_name', 'user_tag', 'user_id',
  'staff_role', 'staff_role_name', 'channel', 'ticket', 'ticket_id',
  'guild', 'guild_id',
];
const TICKET_STAFF_TEXT = ['staff', 'staff_name', 'staff_tag', 'staff_id', 'claimer', 'claimer_name', 'member'];
const TICKET_ICONS = ['icon_server', 'icon_user', 'icon_staff_role', ...BUILTIN_ICONS];
const TICKET_STAFF_ICONS = ['icon_staff', 'icon_claimer'];

export type MessageTypeVars = { text: string[]; icons: string[] };

export const MESSAGE_TYPE_VARS: Record<string, MessageTypeVars> = {
  warn: { text: [...MOD_TEXT, 'reason', 'count', 'threshold'], icons: MOD_ICONS },
  ban: { text: [...MOD_TEXT, 'reason'], icons: MOD_ICONS },
  ban_dm: { text: [...MOD_TEXT, 'reason'], icons: MOD_ICONS },
  kick: { text: [...MOD_TEXT, 'reason'], icons: MOD_ICONS },
  kick_dm: { text: [...MOD_TEXT, 'reason'], icons: MOD_ICONS },
  timeout: { text: [...MOD_TEXT, 'reason', 'duration'], icons: MOD_ICONS },
  timeout_dm: { text: [...MOD_TEXT, 'reason', 'duration'], icons: MOD_ICONS },
  unwarn: { text: [...MOD_TEXT, 'count', 'remaining', 'threshold'], icons: MOD_ICONS },
  unwarn_dm: { text: [...MOD_TEXT, 'count', 'remaining', 'threshold'], icons: MOD_ICONS },
  unban: { text: [...MOD_TEXT, 'reason'], icons: MOD_ICONS },
  auto_ban: { text: [...MOD_TEXT, 'reason', 'count', 'threshold'], icons: MOD_ICONS },
  auto_ban_public: { text: [...MOD_TEXT, 'reason', 'count', 'threshold'], icons: MOD_ICONS },
  verification: { text: ['guild', 'guild_id'], icons: ['icon_server', ...BUILTIN_ICONS] },
  welcome: { text: ['user', 'user_tag', 'user_id', 'server', 'member_count', 'mention'], icons: ['icon_server', ...BUILTIN_ICONS] },
  goodbye: { text: ['user', 'user_tag', 'user_id', 'server', 'member_count', 'mention'], icons: ['icon_server', ...BUILTIN_ICONS] },
  ticket_welcome: { text: [...TICKET_TEXT, 'asunto', 'descripcion'], icons: TICKET_ICONS },
  ticket_claimed: { text: [...TICKET_TEXT, ...TICKET_STAFF_TEXT], icons: [...TICKET_ICONS, ...TICKET_STAFF_ICONS] },
  ticket_claimed_dm: { text: [...TICKET_TEXT, ...TICKET_STAFF_TEXT], icons: [...TICKET_ICONS, ...TICKET_STAFF_ICONS] },
  ticket_paused: { text: [...TICKET_TEXT, ...TICKET_STAFF_TEXT], icons: [...TICKET_ICONS, ...TICKET_STAFF_ICONS] },
  ticket_resumed: { text: [...TICKET_TEXT, ...TICKET_STAFF_TEXT], icons: [...TICKET_ICONS, ...TICKET_STAFF_ICONS] },
  ticket_closing: { text: [...TICKET_TEXT, ...TICKET_STAFF_TEXT, 'reason'], icons: [...TICKET_ICONS, ...TICKET_STAFF_ICONS] },
};

/** Todas las claves de icono que el bot conoce (para validar `{{icon_*}}` en el dashboard). */
export const ICON_VAR_KEYS = Array.from(
  new Set(Object.values(MESSAGE_TYPE_VARS).flatMap((v) => v.icons).concat('icon_mod'))
);

const toTokens = (keys: string[]) => keys.map((k) => `{{${k}}}`).join(' ');

/** Tokens de texto del tipo de mensaje (título, descripción, footer, autor). */
export function textVarsFor(messageKey: string): string {
  return toTokens(MESSAGE_TYPE_VARS[messageKey]?.text || []);
}

/** Tokens `{{icon_*}}` del tipo de mensaje (imagen, miniatura, iconos). */
export function iconVarsFor(messageKey: string): string {
  return toTokens(MESSAGE_TYPE_VARS[messageKey]?.icons || []);
}

/** Token del campo Fecha. */
export const DATE_VARS = '{{timestamp}}';

/** Fecha: vacío, `{{timestamp}}` / `{{now}}` / `{{fecha}}` o una fecha ISO. */
export function isValidTimestampValue(raw: string): boolean {
  const t = raw.trim();
  if (!t) return true;
  if (/^\{\{(timestamp|now|fecha)\}\}$/i.test(t)) return true;
  return !Number.isNaN(Date.parse(t));
}

/* Recomendadas ("Para este mensaje"): selección corta por tipo de mensaje y tipo de campo. */
const REC_MOD = { text: ['user', 'moderator', 'reason'], icons: ['icon_user', 'icon_moderator', 'icon_server'] };
const REC_TICKET_STAFF = {
  text: ['user', 'staff', 'staff_role', 'ticket', 'channel'],
  icons: ['icon_staff', 'icon_user', 'icon_server'],
};

export const MESSAGE_TYPE_RECOMMENDED: Record<string, MessageTypeVars> = {
  warn: { text: ['user', 'moderator', 'reason', 'count', 'threshold'], icons: REC_MOD.icons },
  ban: REC_MOD,
  ban_dm: { text: ['guild', 'reason', 'moderator'], icons: ['icon_server', 'icon_moderator'] },
  kick: REC_MOD,
  kick_dm: { text: ['guild', 'reason', 'moderator'], icons: ['icon_server', 'icon_moderator'] },
  timeout: { text: ['user', 'moderator', 'reason', 'duration'], icons: REC_MOD.icons },
  timeout_dm: { text: ['guild', 'reason', 'duration', 'moderator'], icons: ['icon_server', 'icon_moderator'] },
  unwarn: { text: ['user', 'moderator', 'count', 'remaining'], icons: REC_MOD.icons },
  unwarn_dm: { text: ['guild', 'count', 'remaining', 'moderator'], icons: ['icon_server', 'icon_moderator'] },
  unban: { text: ['user', 'user_id', 'moderator', 'reason'], icons: REC_MOD.icons },
  auto_ban: { text: ['guild', 'threshold', 'count', 'reason'], icons: ['icon_server', 'icon_user'] },
  auto_ban_public: { text: ['user', 'threshold', 'count', 'reason'], icons: ['icon_user', 'icon_server'] },
  verification: { text: ['guild'], icons: ['icon_server'] },
  welcome: { text: ['mention', 'user', 'server', 'member_count'], icons: ['icon_server'] },
  goodbye: { text: ['mention', 'user', 'server', 'member_count'], icons: ['icon_server'] },
  ticket_welcome: {
    text: ['user', 'asunto', 'descripcion', 'staff_role', 'channel'],
    icons: ['icon_user', 'icon_server', 'icon_staff_role'],
  },
  ticket_claimed: REC_TICKET_STAFF,
  ticket_claimed_dm: { text: ['staff', 'guild', 'ticket', 'channel'], icons: ['icon_staff', 'icon_server'] },
  ticket_paused: REC_TICKET_STAFF,
  ticket_resumed: REC_TICKET_STAFF,
  ticket_closing: { text: ['user', 'staff', 'reason', 'ticket'], icons: ['icon_staff', 'icon_user', 'icon_server'] },
};

/** Tokens recomendados para un mensaje y tipo de campo; solo variables que el bot rellena. */
export function recommendedVarsFor(messageKey: string, kind: 'text' | 'icons' | 'date'): string {
  if (kind === 'date') return DATE_VARS;
  const all = new Set(MESSAGE_TYPE_VARS[messageKey]?.[kind] || []);
  const rec = MESSAGE_TYPE_RECOMMENDED[messageKey]?.[kind] || [];
  // El banner por defecto siempre se sugiere en campos de imagen.
  const keys = kind === 'icons' ? [...rec, 'icon_banner'] : rec;
  return toTokens(keys.filter((k) => all.has(k)));
}
