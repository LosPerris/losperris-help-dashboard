import { sampleVarMap } from '@/lib/messageVars';

/**
 * Textos por defecto del bot (`translations/*.json`), para la vista previa y como base editable.
 * `footer` vacío = el bot no pone footer en ese mensaje (salvo que escribas uno).
 */
type DefaultText = { title: string; desc: string; footer: string };

const ES: Record<string, DefaultText> = {
  warn: {
    title: '⚠️ Advertencia oficial',
    desc: '**{{user}}** ha recibido una advertencia formal en este servidor.',
    footer: 'Moderador: {{moderator_tag}}',
  },
  ban: { title: '🔨 Usuario baneado', desc: '**{{user}}** ha sido baneado del servidor.', footer: 'Moderador: {{moderator_tag}}' },
  ban_dm: {
    title: '🔨 Has sido baneado',
    desc: 'Has sido baneado del servidor **{{guild}}**.\n\n**Motivo:** {{reason}}',
    footer: '',
  },
  kick: { title: '👢 Usuario expulsado', desc: '**{{user}}** ha sido expulsado del servidor.', footer: 'Moderador: {{moderator_tag}}' },
  kick_dm: {
    title: '🚪 Has sido expulsado',
    desc: '🚨 **EXPULSIÓN OFICIAL** 🚨\nHas sido expulsado del servidor **{{guild}}**.\n\n**Motivo:** {{reason}}',
    footer: '',
  },
  timeout: { title: '🔇 Usuario aislado', desc: '**{{user}}** ha sido aislado temporalmente.', footer: 'Acción ejecutada por {{moderator_tag}}' },
  timeout_dm: {
    title: '🔇 Has sido aislado',
    desc: '🚨 **AISLAMIENTO OFICIAL** 🚨\nHas sido puesto en aislamiento (timeout) en el servidor **{{guild}}**.\n\nDurante este tiempo no podrás enviar mensajes, reaccionar ni conectarte a canales de voz.',
    footer: '',
  },
  unwarn: {
    title: '🔧 Advertencias eliminadas',
    desc: 'Se han quitado **{{count}}** advertencia(s) a {{user}}.',
    footer: '',
  },
  unwarn_dm: {
    title: '✅ Te han quitado advertencias',
    desc: 'Un moderador te ha quitado **{{count}}** advertencia(s) en **{{guild}}**.',
    footer: '',
  },
  unban: {
    title: '✅ Usuario desbaneado',
    desc: 'El usuario con ID `{{userId}}` ha sido desbaneado.',
    footer: '',
  },
  auto_ban: {
    title: '🚫 Has sido baneado',
    desc: 'Fuiste baneado de **{{guild}}** por acumular {{threshold}} advertencias.',
    footer: '',
  },
  auto_ban_public: {
    title: '',
    desc: '🚫 {{user}} ha sido baneado por {{threshold}} warns.',
    footer: '',
  },
  verification: {
    title: '🛡️ Verificación Requerida',
    desc: 'Para acceder al servidor completo, por favor completa la verificación de seguridad haciendo clic en el botón de abajo.',
    footer: 'Protección por {{provider}}',
  },
  welcome: {
    title: '👋 ¡Bienvenid@!',
    desc: '¡Bienvenid@ a **{{server}}**, {{mention}}! 🎉',
    footer: '',
  },
  goodbye: {
    title: '👋 Hasta pronto',
    desc: '¡Adiós {{mention}}! Te extrañaremos 😢',
    footer: '',
  },
  ticket_welcome: {
    title: '🎫 Ticket: {{asunto}}',
    desc: '¡Hola {{user}}! 👋\n\nGracias por abrir este ticket. Nuestro equipo de **Soporte** ha sido notificado y te atenderá a la brevedad posible.\n\n> 💡 **Mientras esperas:**\n> Intenta aportar toda la información adicional posible (fotos, pruebas o enlaces) para agilizar tu caso.\n\n📝 **Tu descripción del problema:**\n>>> {{descripcion}}',
    footer: 'LosPerris - Esperando staff',
  },
  ticket_claimed: {
    title: '🙋‍♂️ ¡Ticket Reclamado!',
    desc: 'Este ticket será atendido personalmente por {{staff}}.',
    footer: 'LosPerris - Atendido por {{staff_tag}}',
  },
  ticket_claimed_dm: {
    title: '👨‍💻 Ticket Atendido',
    desc: 'Tu ticket en **{{guild}}** ha sido asignado.',
    footer: '',
  },
  ticket_paused: {
    title: '⏸️ Ticket Pausado',
    desc: 'El staff {{staff}} ha pausado temporalmente este ticket.\nEl creador del ticket no puede enviar mensajes hasta que se reanude.',
    footer: '',
  },
  ticket_resumed: {
    title: '▶️ Ticket Reanudado',
    desc: 'El staff {{staff}} ha reanudado este ticket.\nYa puedes volver a escribir.',
    footer: '',
  },
  ticket_closing: {
    title: '🔒 Ticket Cerrado',
    desc: 'El ticket se cerrará en **15 segundos**.\n\n🗂️ **Motivo:** {{reason}}',
    footer: '',
  },
};

const EN: Record<string, DefaultText> = {
  warn: {
    title: '⚠️ Official warning',
    desc: '**{{user}}** has received a formal warning on this server.',
    footer: 'Moderator: {{moderator_tag}}',
  },
  ban: { title: '🔨 User banned', desc: '**{{user}}** has been banned from the server.', footer: 'Moderator: {{moderator_tag}}' },
  ban_dm: {
    title: '🔨 You have been banned',
    desc: 'You have been banned from **{{guild}}**.\n\n**Reason:** {{reason}}',
    footer: '',
  },
  kick: { title: '👢 User kicked', desc: '**{{user}}** has been kicked from the server.', footer: 'Moderator: {{moderator_tag}}' },
  kick_dm: {
    title: '🚪 You have been kicked',
    desc: '🚨 **OFFICIAL KICK** 🚨\nYou have been removed from **{{guild}}**.\n\n> **Reason:** {{reason}}',
    footer: '',
  },
  timeout: { title: '🔇 User timed out', desc: '**{{user}}** has been placed in timeout.', footer: 'Action executed by {{moderator_tag}}' },
  timeout_dm: {
    title: '🔇 You have been timed out',
    desc: '🚨 **OFFICIAL TIMEOUT** 🚨\nYou have been placed in timeout in **{{guild}}**.\n\nDuring this time, you will not be able to send messages, react, or join voice channels.',
    footer: '',
  },
  unwarn: {
    title: '🔧 Warnings removed',
    desc: '**{{count}}** warning(s) have been removed from {{user}}.',
    footer: '',
  },
  unwarn_dm: {
    title: '✅ Warnings removed',
    desc: 'A moderator removed **{{count}}** warning(s) from you in **{{guild}}**.',
    footer: '',
  },
  unban: { title: '✅ User unbanned', desc: 'User with ID `{{userId}}` has been unbanned.', footer: '' },
  auto_ban: {
    title: '🚫 You have been banned',
    desc: '🚨 **ACCOUNT BANNED** 🚨\nYou were banned from **{{guild}}** because you reached the limit of {{threshold}} warnings.',
    footer: '',
  },
  auto_ban_public: { title: '', desc: '🚫 {{user}} has been banned for {{threshold}} warns.', footer: '' },
  verification: {
    title: '🛡️ Verification Required',
    desc: 'To access the full server, please complete the security verification by clicking the button below.',
    footer: 'Protected by {{provider}}',
  },
  welcome: {
    title: '👋 Welcome!',
    desc: 'Welcome to **{{server}}**, {{mention}}! 🎉',
    footer: '',
  },
  goodbye: {
    title: '👋 Goodbye',
    desc: 'Sad to see you go, {{mention}}! 😢',
    footer: '',
  },
  ticket_welcome: {
    title: '🎫 Ticket: {{asunto}}',
    desc: 'Hello {{user}}! 👋\n\nThanks for opening this ticket. Our **Support Team** has been notified and will be with you shortly.\n\n> 💡 **While you wait:**\n> Feel free to provide any extra details, screenshots, or links to speed things up.\n\n📝 **Your reported issue:**\n>>> {{descripcion}}',
    footer: 'LosPerris - Waiting for staff',
  },
  ticket_claimed: {
    title: '🙋‍♂️ Ticket Claimed!',
    desc: 'This ticket will be handled personally by {{staff}}.',
    footer: 'LosPerris - Handled by {{staff_tag}}',
  },
  ticket_claimed_dm: {
    title: '👨‍💻 Ticket Handled',
    desc: 'Your ticket in **{{guild}}** has been assigned.',
    footer: '',
  },
  ticket_paused: {
    title: '⏸️ Ticket Paused',
    desc: 'Staff {{staff}} has temporarily paused this ticket.\nThe ticket creator cannot send messages until resumed.',
    footer: '',
  },
  ticket_resumed: {
    title: '▶️ Ticket Resumed',
    desc: 'Staff {{staff}} has resumed this ticket.\nYou can now type again.',
    footer: '',
  },
  ticket_closing: {
    title: '🔒 Ticket Closed',
    desc: 'The ticket will be closed in **15 seconds**.\n\n🗂️ **Reason:** {{reason}}',
    footer: '',
  },
};

/** Proveedor del captcha tal como lo nombra el bot en el footer de verificación. */
export function verificationProviderName(provider: unknown): string {
  return provider === 'google' ? 'Google' : 'Cloudflare';
}

/**
 * Textos por defecto del bot. `verificationProvider` = `settings.verification_provider`
 * (el footer de verificación dice «Protección por Cloudflare/Google», como el bot).
 */
export function defaultMessageText(
  key: string,
  language: unknown,
  opts: { verificationProvider?: unknown } = {}
): DefaultText {
  const table = language === 'en' ? EN : ES;
  const d = table[key] || ES[key] || { title: '', desc: '', footer: '' };
  if (key !== 'verification') return d;
  return { ...d, footer: d.footer.replace('{{provider}}', verificationProviderName(opts.verificationProvider)) };
}

/**
 * Icono del footer por defecto del bot (si no pones ninguno). Igual que en Help:
 * warn/ban/kick/timeout → avatar del moderador; ticket atendido → avatar del staff; resto → icono del servidor.
 */
const FOOTER_ICON_DEFAULTS: Record<string, string> = {
  warn: '{{icon_moderator}}',
  ban: '{{icon_moderator}}',
  kick: '{{icon_moderator}}',
  timeout: '{{icon_moderator}}',
  ticket_claimed: '{{icon_staff}}',
};

export function defaultFooterIcon(key: string): string {
  return FOOTER_ICON_DEFAULTS[key] || '{{icon_server}}';
}

/** Miniatura por defecto (la que pone cada comando): anuncios públicos → avatar del usuario, ticket atendido → staff. */
const THUMB_DEFAULTS: Record<string, string> = {
  warn: '{{icon_user}}',
  ban: '{{icon_user}}',
  kick: '{{icon_user}}',
  timeout: '{{icon_user}}',
  unwarn: '{{icon_user}}',
  auto_ban_public: '{{icon_user}}',
  ticket_claimed: '{{icon_staff}}',
  ticket_claimed_dm: '{{icon_staff}}',
};

export function defaultThumbnail(key: string): string {
  return THUMB_DEFAULTS[key] || '{{icon_server}}';
}

/** Rellena las variables con ejemplos para que la vista previa se lea como en Discord. */
export function fillPreviewVars(text: string, guildName: string) {
  const map = sampleVarMap(guildName);
  map.member = map.staff || '@Staff';
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => map[key] ?? match);
}
