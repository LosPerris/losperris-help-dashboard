import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decideGuildAccess } from './guildAccess';
import { buildSettingsPatch, mergeSettings } from './settingsPatch';

const GUILD = '1158802490561667103';

describe('decideGuildAccess', () => {
  it('returns 401 without a session', () => {
    const result = decideGuildAccess({ hasUser: false, botPresent: true, permissions: '32' });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 401);
  });

  it('returns 403 without Manage Guild', () => {
    const result = decideGuildAccess({ hasUser: true, botPresent: true, permissions: '0' });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 403);
  });

  it('returns 403 when the bot is absent', () => {
    const result = decideGuildAccess({ hasUser: true, botPresent: false, permissions: '32' });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 403);
  });

  it('allows a manager when the bot is in the guild', () => {
    const result = decideGuildAccess({ hasUser: true, botPresent: true, permissions: '32' });
    assert.equal(result.ok, true);
  });
});

describe('buildSettingsPatch', () => {
  it('ignores unknown keys', () => {
    const result = buildSettingsPatch({ injected: 'x', guild_language: 'es' });
    assert.ok('patch' in result);
    if ('patch' in result) {
      assert.equal('injected' in result.patch, false);
      assert.equal(result.patch.guild_language, 'es');
    }
  });

  it('ignores ticket panel keys on the generic settings route', () => {
    const result = buildSettingsPatch({ [`ticket_panel_${GUILD}`]: '{}' });
    assert.ok('patch' in result);
    if ('patch' in result) assert.equal(Object.keys(result.patch).length, 0);
  });

  it('rejects titles over 256 characters', () => {
    const result = buildSettingsPatch({ warn_title: 'a'.repeat(257) });
    assert.ok('error' in result);
  });

  it('rejects channel ids that are not snowflakes', () => {
    const result = buildSettingsPatch({ warn_channel: 'not-an-id' });
    assert.ok('error' in result);
  });

  it('accepts a snowflake channel', () => {
    const result = buildSettingsPatch({ warn_channel: GUILD });
    assert.ok('patch' in result);
    if ('patch' in result) assert.equal(result.patch.warn_channel, GUILD);
  });

  it('accepts http(s) image urls and rejects junk', () => {
    const ok = buildSettingsPatch({ warn_image_url: 'https://cdn.example.com/a.png' });
    assert.ok('patch' in ok);
    if ('patch' in ok) assert.equal(ok.patch.warn_image_url, 'https://cdn.example.com/a.png');
    const bad = buildSettingsPatch({ warn_image_url: 'not-a-url' });
    assert.ok('error' in bad);
  });

  it('accepts author name', () => {
    const ok = buildSettingsPatch({ ticket_welcome_author_name: 'Soporte' });
    assert.ok('patch' in ok);
    if ('patch' in ok) assert.equal(ok.patch.ticket_welcome_author_name, 'Soporte');
  });

  it('accepts custom footer text and clears empty', () => {
    const ok = buildSettingsPatch({ warn_footer: 'Moderado por el staff' });
    assert.ok('patch' in ok);
    if ('patch' in ok) assert.equal(ok.patch.warn_footer, 'Moderado por el staff');
    const cleared = buildSettingsPatch({ verification_footer: '' });
    assert.ok('patch' in cleared);
    if ('patch' in cleared) assert.equal(cleared.patch.verification_footer, null);
  });
});

describe('mergeSettings', () => {
  it('deletes null keys and keeps the rest', () => {
    assert.deepEqual(mergeSettings({ a: 1, b: 2 }, { b: null, c: 3 }), { a: 1, c: 3 });
  });
});
