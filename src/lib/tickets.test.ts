import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildPanelMessage,
  listPanels,
  messageHasTicketButton,
  normalizePanelConfig,
  validatePanelRefs,
} from './tickets';

const MSG = '1158802490561667103';
const ROLE = '1158802490561667200';
const ROLE2 = '1158802490561667201';
const LOGS = '1158802490561667300';

const roles = [
  { id: ROLE, managed: false },
  { id: ROLE2, managed: false },
  { id: '1158802490561667299', managed: true },
];
const channels = [
  { id: LOGS, type: 0 },
  { id: '1158802490561667301', type: 2 },
];

describe('listPanels', () => {
  it('reads new and legacy keys, preferring the first seen', () => {
    const panels = listPanels({
      [`ticket_panel_${MSG}`]: JSON.stringify({ rol_staff1: ROLE }),
      [`ticket_config_${MSG}`]: JSON.stringify({ rol_staff1: ROLE2 }),
      ticket_panel_bad: '{}',
      other: 'x',
    });
    assert.equal(panels.length, 1);
    assert.equal(panels[0].config.rol_staff1, ROLE);
  });

  it('accepts object values and skips invalid JSON', () => {
    const panels = listPanels({
      [`ticket_panel_${MSG}`]: { rol_staff1: ROLE },
      ticket_panel_1158802490561667104: '{nope',
    });
    assert.deepEqual(panels.map((p) => p.messageId), [MSG]);
  });
});

describe('normalizePanelConfig', () => {
  it('falls back to the default color and clears empty ids', () => {
    const c = normalizePanelConfig({ rol_staff1: ROLE, rol_staff2: '', color_embed: 'red' });
    assert.equal(c.color_embed, '#2ecc71');
    assert.equal(c.rol_staff2, null);
  });

  it('uses the validated channel over client values', () => {
    const c = normalizePanelConfig(
      { rol_staff1: ROLE, canal_panel_id: '1', canal_panel_nombre: 'fake' },
      { id: LOGS, name: 'soporte' }
    );
    assert.equal(c.canal_panel_id, LOGS);
    assert.equal(c.canal_panel_nombre, 'soporte');
  });
});

describe('validatePanelRefs', () => {
  it('accepts roles and log channel from the guild', () => {
    const c = normalizePanelConfig({ rol_staff1: ROLE, rol_staff2: ROLE2, canal_logs: LOGS });
    assert.equal(validatePanelRefs(c, roles, channels), null);
  });

  it('rejects roles from another guild or managed roles', () => {
    assert.ok(validatePanelRefs({ rol_staff1: '1158802490561667999' }, roles, channels));
    assert.ok(validatePanelRefs({ rol_staff1: '1158802490561667299' }, roles, channels));
    assert.ok(validatePanelRefs({ rol_staff1: ROLE, rol_staff2: '1158802490561667999' }, roles, channels));
  });

  it('rejects a log channel that is not a text channel of the guild', () => {
    assert.ok(validatePanelRefs({ rol_staff1: ROLE, canal_logs: '1158802490561667301' }, roles, channels));
    assert.ok(validatePanelRefs({ rol_staff1: ROLE, canal_logs: '1158802490561667999' }, roles, channels));
  });
});

describe('messageHasTicketButton', () => {
  it('only matches the create button', () => {
    const btn = (custom_id: string) => ({ components: [{ components: [{ custom_id }] }] });
    assert.equal(messageHasTicketButton(btn('ticket_create_btn')), true);
    assert.equal(messageHasTicketButton(btn('ticket_close')), false);
    assert.equal(messageHasTicketButton({}), false);
  });
});

describe('buildPanelMessage', () => {
  it('uses the guild language', () => {
    const base = { guildName: 'LP', iconUrl: null, color: '#fff' };
    const en = buildPanelMessage({ ...base, language: 'en' });
    const es = buildPanelMessage({ ...base, language: undefined });
    assert.equal(en.embeds[0].title, '🎫 Support System');
    assert.equal(es.embeds[0].title, '🎫 Sistema de Tickets');
    assert.equal(en.embeds[0].color, 0xffffff);
  });
});
