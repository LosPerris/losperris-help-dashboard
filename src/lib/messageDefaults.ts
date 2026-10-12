/** Textos por defecto del bot (`translations/*.json`), para la vista previa y como base editable. */
type DefaultText = { title: string; desc: string; footer: string };

const MOD_FOOTER = { es: 'Moderador: Moderador#0001', en: 'Moderator: Moderator#0001' };

const ES: Record<string, DefaultText> = {
  warn: {
    title: '⚠️ Advertencia oficial',
    desc: '**{{user}}** ha recibido una advertencia formal en este servidor.',
    footer: MOD_FOOTER.es,
  },
  ban: { title: '🔨 Usuario baneado', desc: '**{{user}}** ha sido baneado del servidor.', footer: MOD_FOOTER.es },
  ban_dm: {
    title: '🔨 Has sido baneado',
    desc: 'Has sido baneado del servidor **{{guild}}**.\n\n**Motivo:** {{reason}}',
    footer: '{{guild}}',
  },
  kick: { title: '👢 Usuario expulsado', desc: '**{{user}}** ha sido expulsado del servidor.', footer: MOD_FOOTER.es },
  kick_dm: {
    title: '🚪 Has sido expulsado',
    desc: '🚨 **EXPULSIÓN OFICIAL** 🚨\nHas sido expulsado del servidor **{{guild}}**.\n\n**Motivo:** {{reason}}',
    footer: '{{guild}}',
  },
  timeout: { title: '🔇 Usuario aislado', desc: '**{{user}}** ha sido aislado temporalmente.', footer: MOD_FOOTER.es },
  timeout_dm: {
    title: '🔇 Has sido aislado',
    desc: '🚨 **AISLAMIENTO OFICIAL** 🚨\nHas sido puesto en aislamiento (timeout) en el servidor **{{guild}}**.\n\nDurante este tiempo no podrás enviar mensajes, reaccionar ni conectarte a canales de voz.',
    footer: '{{guild}}',
  },
  unwarn: {
    title: '🔧 Advertencias eliminadas',
    desc: 'Se han quitado **{{count}}** advertencia(s) a {{user}}.',
    footer: MOD_FOOTER.es,
  },
  unwarn_dm: {
    title: '✅ Te han quitado advertencias',
    desc: 'Un moderador te ha quitado **{{count}}** advertencia(s) en **{{guild}}**.',
    footer: '{{guild}}',
  },
  unban: {
    title: '✅ Usuario desbaneado',
    desc: 'El usuario con ID `{{userId}}` ha sido desbaneado.',
    footer: MOD_FOOTER.es,
  },
  auto_ban: {
    title: '🚫 Has sido baneado',
    desc: 'Fuiste baneado de **{{guild}}** por acumular {{threshold}} advertencias.',
    footer: '{{guild}}',
  },
  auto_ban_public: {
    title: '',
    desc: '🚫 {{user}} ha sido baneado por {{threshold}} warns.',
    footer: MOD_FOOTER.es,
  },
  verification: {
    title: '🛡️ Verificación Requerida',
    desc: 'Para acceder al servidor completo, por favor completa la verificación de seguridad haciendo clic en el botón de abajo.',
    footer: 'Requiere Cloudflare',
  },
  ticket_welcome: {
    title: '🎫 Ticket: {{asunto}}',
    desc: '¡Hola {{user}}! 👋\n\nGracias por abrir este ticket. Nuestro equipo de **Soporte** ha sido notificado y te atenderá a la brevedad posible.\n\n> 💡 **Mientras esperas:**\n> Intenta aportar toda la información adicional posible (fotos, pruebas o enlaces) para agilizar tu caso.\n\n📝 **Tu descripción del problema:**\n>>> {{descripcion}}',
    footer: 'LosPerris - Esperando staff',
  },
  ticket_claimed: {
    title: '🙋‍♂️ ¡Ticket Reclamado!',
    desc: 'Este ticket será atendido personalmente por {{staff}}.',
    footer: 'LosPerris - Atendido por Staff',
  },
  ticket_claimed_dm: {
    title: '👨‍💻 Ticket Atendido',
    desc: 'Tu ticket en **{{guild}}** ha sido asignado.',
    footer: '{{guild}}',
  },
  ticket_paused: {
    title: '⏸️ Ticket Pausado',
    desc: 'El staff {{staff}} ha pausado temporalmente este ticket.\nEl creador del ticket no puede enviar mensajes hasta que se reanude.',
    footer: '{{guild}}',
  },
  ticket_resumed: {
    title: '▶️ Ticket Reanudado',
    desc: 'El staff {{staff}} ha reanudado este ticket.\nYa puedes volver a escribir.',
    footer: '{{guild}}',
  },
  ticket_closing: {
    title: '🔒 Ticket Cerrado',
    desc: 'El ticket se cerrará en **15 segundos**.\n\n🗂️ **Motivo:** {{reason}}',
    footer: '{{guild}}',
  },
};

const EN: Record<string, DefaultText> = {
  warn: {
    title: '⚠️ Official warning',
    desc: '**{{user}}** has received a formal warning on this server.',
    footer: MOD_FOOTER.en,
  },
  ban: { title: '🔨 User banned', desc: '**{{user}}** has been banned from the server.', footer: MOD_FOOTER.en },
  ban_dm: {
    title: '🔨 You have been banned',
    desc: 'You have been banned from **{{guild}}**.\n\n**Reason:** {{reason}}',
    footer: '{{guild}}',
  },
  kick: { title: '👢 User kicked', desc: '**{{user}}** has been kicked from the server.', footer: MOD_FOOTER.en },
  kick_dm: {
    title: '🚪 You have been kicked',
    desc: '🚨 **OFFICIAL KICK** 🚨\nYou have been removed from **{{guild}}**.\n\n> **Reason:** {{reason}}',
    footer: '{{guild}}',
  },
  timeout: { title: '🔇 User timed out', desc: '**{{user}}** has been placed in timeout.', footer: MOD_FOOTER.en },
  timeout_dm: {
    title: '🔇 You have been timed out',
    desc: '🚨 **OFFICIAL TIMEOUT** 🚨\nYou have been placed in timeout in **{{guild}}**.\n\nDuring this time, you will not be able to send messages, react, or join voice channels.',
    footer: '{{guild}}',
  },
  unwarn: {
    title: '🔧 Warnings removed',
    desc: '**{{count}}** warning(s) have been removed from {{user}}.',
    footer: MOD_FOOTER.en,
  },
  unwarn_dm: {
    title: '✅ Warnings removed',
    desc: 'A moderator removed **{{count}}** warning(s) from you in **{{guild}}**.',
    footer: '{{guild}}',
  },
  unban: { title: '✅ User unbanned', desc: 'User with ID `{{userId}}` has been unbanned.', footer: MOD_FOOTER.en },
  auto_ban: {
    title: '🚫 You have been banned',
    desc: '🚨 **ACCOUNT BANNED** 🚨\nYou were banned from **{{guild}}** because you reached the limit of {{threshold}} warnings.',
    footer: '{{guild}}',
  },
  auto_ban_public: { title: '', desc: '🚫 {{user}} has been banned for {{threshold}} warns.', footer: MOD_FOOTER.en },
  verification: {
    title: '🛡️ Verification Required',
    desc: 'To access the full server, please complete the security verification by clicking the button below.',
    footer: 'Requires Cloudflare',
  },
  ticket_welcome: {
    title: '🎫 Ticket: {{asunto}}',
    desc: 'Hello {{user}}! 👋\n\nThanks for opening this ticket. Our **Support Team** has been notified and will be with you shortly.\n\n> 💡 **While you wait:**\n> Feel free to provide any extra details, screenshots, or links to speed things up.\n\n📝 **Your reported issue:**\n>>> {{descripcion}}',
    footer: 'LosPerris - Waiting for staff',
  },
  ticket_claimed: {
    title: '🙋‍♂️ Ticket Claimed!',
    desc: 'This ticket will be handled personally by {{staff}}.',
    footer: 'LosPerris - Handled by Staff',
  },
  ticket_claimed_dm: {
    title: '👨‍💻 Ticket Handled',
    desc: 'Your ticket in **{{guild}}** has been assigned.',
    footer: '{{guild}}',
  },
  ticket_paused: {
    title: '⏸️ Ticket Paused',
    desc: 'Staff {{staff}} has temporarily paused this ticket.\nThe ticket creator cannot send messages until resumed.',
    footer: '{{guild}}',
  },
  ticket_resumed: {
    title: '▶️ Ticket Resumed',
    desc: 'Staff {{staff}} has resumed this ticket.\nYou can now type again.',
    footer: '{{guild}}',
  },
  ticket_closing: {
    title: '🔒 Ticket Closed',
    desc: 'The ticket will be closed in **15 seconds**.\n\n🗂️ **Reason:** {{reason}}',
    footer: '{{guild}}',
  },
};

export function defaultMessageText(key: string, language: unknown): DefaultText {
  const table = language === 'en' ? EN : ES;
  return table[key] || ES[key] || { title: '', desc: '', footer: '' };
}

const SAMPLE_VARS: Record<string, string> = {
  user: '@Usuario',
  staff: '@Staff',
  member: '@Staff',
  reason: 'Spam en varios canales',
  duration: '10 minutos',
  count: '1',
  userId: '123456789012345678',
  threshold: '3',
  asunto: 'Problema con un rol',
  descripcion: 'No me aparece el rol después de verificarme.',
};

/** Rellena las variables con ejemplos para que la vista previa se lea como en Discord. */
export function fillPreviewVars(text: string, guildName: string) {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) =>
    key === 'guild' ? guildName : (SAMPLE_VARS[key] ?? match)
  );
}
