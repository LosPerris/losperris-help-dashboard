/**
 * Paridad bot ↔ dashboard. Lee el código del bot (Help) y comprueba que los textos por
 * defecto, los footers, las imágenes integradas y el catálogo de variables coinciden.
 * Ruta del bot: HELP_BOT_DIR o, por defecto, ../../zbot/js/Help desde la raíz del dashboard.
 * Si el bot no está en esa ruta, los tests se omiten (no fallan).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { defaultMessageText } from './messageDefaults';
import { BUILTIN_ICON_URLS, MESSAGE_TYPE_VARS } from './messageVars';

const BOT = process.env.HELP_BOT_DIR || path.resolve(process.cwd(), '../../zbot/js/Help');
const hasBot = fs.existsSync(path.join(BOT, 'translations', 'es.json'));
const skip = hasBot ? false : `bot no encontrado en ${BOT} (define HELP_BOT_DIR)`;

const read = (rel: string) => fs.readFileSync(path.join(BOT, rel), 'utf8');
const lang = (l: string) => {
  const json = JSON.parse(read(`translations/${l}.json`));
  return (p: string): string =>
    p.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], json) as string;
};

/** Tipo de mensaje del dashboard → claves i18n del bot (utils/customMessages.ts). */
const TEXT_KEYS: Record<string, [string, string]> = {
  warn: ['commands.warn.issuedTitle', 'commands.warn.issuedDesc'],
  ban: ['commands.ban.successTitle', 'commands.ban.successDesc'],
  ban_dm: ['commands.ban.dmTitle', 'commands.ban.dmDesc'],
  kick: ['commands.kick.successTitle', 'commands.kick.successDesc'],
  kick_dm: ['commands.kick.dmTitle', 'commands.kick.dmDesc'],
  timeout: ['commands.timeout.successTitle', 'commands.timeout.successDesc'],
  timeout_dm: ['commands.timeout.dmTitle', 'commands.timeout.dmDesc'],
  unwarn: ['commands.unwarn.successTitle', 'commands.unwarn.successDesc'],
  unwarn_dm: ['commands.unwarn.dmTitle', 'commands.unwarn.dmDesc'],
  unban: ['commands.unban.successTitle', 'commands.unban.successDesc'],
  auto_ban: ['commands.warn.autoBanDmTitle', 'commands.warn.autoBanDmDesc'],
  ticket_welcome: ['tickets.welcomeTitle', 'tickets.welcomeDesc'],
  ticket_claimed: ['tickets.claimedTitle', 'tickets.claimedDesc'],
  ticket_claimed_dm: ['tickets.dmClaimedTitle', 'tickets.dmClaimedDesc'],
  ticket_paused: ['tickets.pauseTitle', 'tickets.pauseDesc'],
  ticket_resumed: ['tickets.resumeTitle', 'tickets.resumeDesc'],
  ticket_closing: ['tickets.closeBubbleTitle', 'tickets.closeBubbleDesc'],
};

/** Footer por defecto: clave i18n del bot + variables con las que el bot la rellena. */
const FOOTER_KEYS: Record<string, [string, Record<string, string>]> = {
  warn: ['commands.kick.moderatorFooter', { mod: '{{moderator_tag}}' }],
  ban: ['commands.kick.moderatorFooter', { mod: '{{moderator_tag}}' }],
  kick: ['commands.kick.moderatorFooter', { mod: '{{moderator_tag}}' }],
  timeout: ['commands.timeout.actionFooter', { mod: '{{moderator_tag}}' }],
  ticket_welcome: ['tickets.footerPending', {}],
  ticket_claimed: ['tickets.footerClaimed', { user: '{{staff_tag}}' }],
};

const fill = (s: string, vars: Record<string, string>) =>
  s.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g, (m, a, b) => vars[a || b] ?? m);

describe('bot ↔ dashboard sync', { skip }, () => {
  for (const l of ['es', 'en']) {
    it(`textos por defecto (${l})`, () => {
      const t = lang(l);
      for (const [key, [titleKey, descKey]] of Object.entries(TEXT_KEYS)) {
        const d = defaultMessageText(key, l);
        assert.equal(d.title, t(titleKey), `${key} título`);
        assert.equal(d.desc, t(descKey), `${key} descripción`);
      }
      assert.equal(defaultMessageText('auto_ban_public', l).desc, t('commands.warn.autoBanPublic'));
    });

    it(`footers por defecto (${l})`, () => {
      const t = lang(l);
      for (const [key, [footerKey, vars]] of Object.entries(FOOTER_KEYS)) {
        assert.equal(defaultMessageText(key, l).footer, fill(t(footerKey), vars), `${key} footer`);
      }
      // Verificación: el bot pone «Cloudflare» o «Google» según el proveedor configurado.
      for (const [provider, name] of [['cloudflare', 'Cloudflare'], ['google', 'Google'], [undefined, 'Cloudflare']]) {
        assert.equal(
          defaultMessageText('verification', l, { verificationProvider: provider }).footer,
          fill(t('verification.footerReq'), { provider: name as string }),
          `verification footer (${provider})`
        );
      }
    });
  }

  it('el bot rellena los footers de moderación y tickets con las mismas variables', () => {
    for (const f of ['warn', 'ban', 'kick']) {
      assert.match(read(`commands/moderation/${f}.ts`), /moderatorFooter', \{ mod: '\{\{moderator_tag\}\}' \}/, f);
    }
    assert.match(read('commands/moderation/timeout.ts'), /actionFooter', \{ mod: '\{\{moderator_tag\}\}' \}/);
    assert.match(read('utils/tickets/ticketUI.ts'), /footerClaimed', \{ user: '\{\{staff_tag\}\}' \}/);
    assert.match(read('utils/verification/verificationSystem.ts'), /provider === 'cloudflare' \? 'Cloudflare' : 'Google'/);
  });

  it('imágenes integradas ({{icon_banner}}…) iguales', () => {
    const src = read('utils/embedStyle.ts');
    const banner = /DEFAULT_STYLE_IMAGE = '([^']+)'/.exec(src)?.[1];
    const block = /BUILTIN_ICON_URLS[^=]*=\s*\{([\s\S]*?)\};/.exec(src)?.[1] || '';
    const bot: Record<string, string> = {};
    for (const m of block.matchAll(/(icon_\w+):\s*(?:'([^']+)'|DEFAULT_STYLE_IMAGE)/g)) bot[m[1]] = m[2] || banner || '';
    assert.deepEqual(bot, BUILTIN_ICON_URLS);
  });

  it('cada variable del catálogo la rellena el bot (utils/messageContext.ts)', () => {
    const src = read('utils/messageContext.ts');
    const text = new Set(['guild', 'guild_id']);
    const icons = new Set(['icon_server', 'icon_mod', ...Object.keys(BUILTIN_ICON_URLS)]);
    for (const m of src.matchAll(/personPart\('(\w+)'/g)) {
      for (const s of ['', '_name', '_tag', '_id']) text.add(m[1] + s);
      icons.add(`icon_${m[1]}`);
    }
    for (const m of src.matchAll(/ctx\.vars\.(\w+)\s*=/g)) text.add(m[1]);
    for (const m of src.matchAll(/ctx\.icons\.(\w+)\s*=/g)) icons.add(m[1]);
    // Datos propios de cada comando (van en `extra`).
    const extras = new Set(['reason', 'count', 'threshold', 'duration', 'remaining', 'asunto', 'descripcion']);
    for (const [key, v] of Object.entries(MESSAGE_TYPE_VARS)) {
      for (const k of v.text) if (!extras.has(k)) assert.ok(text.has(k), `${key}: {{${k}}} no existe en el bot`);
      for (const k of v.icons) assert.ok(icons.has(k), `${key}: {{${k}}} no existe en el bot`);
    }
  });
});
