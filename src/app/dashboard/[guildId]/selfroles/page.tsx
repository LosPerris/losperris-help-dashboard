'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings, useRoles } from '@/hooks/useGuildSettings';
import { Card, Field, LimitedTextarea, PageHeader, SaveBar, Toggle } from '@/components/ui';
import { ChannelSelect, RoleSelect } from '@/components/ChannelSelect';
import { SectionLoader } from '@/components/PageLoader';
import { useT } from '@/components/I18nProvider';

type SelfRoleRow = { id: string; label: string; emoji?: string };

const KEYS = [
  'selfrole_enabled',
  'selfrole_exclusive',
  'selfrole_channel',
  'selfrole_panel_title',
  'selfrole_panel_desc',
  'selfrole_roles',
] as const;

function parseRoles(raw: unknown): SelfRoleRow[] {
  if (Array.isArray(raw)) return raw as SelfRoleRow[];
  if (typeof raw === 'string') {
    try {
      return parseRoles(JSON.parse(raw));
    } catch {
      return [];
    }
  }
  return [];
}

export default function SelfRolesPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } =
    useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const roles = useRoles(guildId);
  const t = useT();

  const rolesJson = useMemo(() => {
    const rows = parseRoles(settings.selfrole_roles);
    return JSON.stringify(rows, null, 2);
  }, [settings.selfrole_roles]);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const enabled = settings.selfrole_enabled === true;
  const exclusive = settings.selfrole_exclusive === true;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader kicker={t('selfroles.kicker')} title={t('selfroles.title')} description={t('selfroles.description')} />

      <Card title={t('selfroles.instructionsTitle')} description={t('selfroles.instructionsDesc')}>
        <p className="text-sm text-[var(--lp-muted)]">{t('selfroles.instructionsBody')}</p>
      </Card>

      <Card title={t('selfroles.status')} description={t('selfroles.statusDesc')}>
        <Toggle
          label={t('selfroles.enable')}
          hint={t('selfroles.enableHint')}
          checked={enabled}
          onChange={(v) => set('selfrole_enabled', v)}
        />
        <Toggle
          label={t('selfroles.exclusive')}
          hint={t('selfroles.exclusiveHint')}
          checked={exclusive}
          onChange={(v) => set('selfrole_exclusive', v)}
        />
        <ChannelSelect
          label={t('selfroles.channel')}
          subtitle={t('selfroles.channelHint')}
          value={String(settings.selfrole_channel || '')}
          onChange={(v) => set('selfrole_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>

      <Card title={t('selfroles.panel')} description={t('selfroles.panelDesc')}>
        <Field label={t('selfroles.panelTitle')} subtitle={t('selfroles.panelTitleHint')}>
          <LimitedTextarea
            value={String(settings.selfrole_panel_title || '')}
            onChange={(v) => set('selfrole_panel_title', v || null)}
            max={256}
            rows={2}
          />
        </Field>
        <Field label={t('selfroles.panelText')} subtitle={t('selfroles.panelTextHint')}>
          <LimitedTextarea
            value={String(settings.selfrole_panel_desc || '')}
            onChange={(v) => set('selfrole_panel_desc', v || null)}
            max={2000}
            rows={3}
          />
        </Field>
        <RoleSelect
          label={t('selfroles.quickAdd')}
          subtitle={t('selfroles.quickAddHint')}
          value=""
          onChange={(roleId) => {
            if (!roleId) return;
            const role = roles.find((r) => r.id === roleId);
            const rows = parseRoles(settings.selfrole_roles);
            if (rows.some((r) => r.id === roleId) || rows.length >= 25) return;
            set('selfrole_roles', [...rows, { id: roleId, label: role?.name || roleId }]);
          }}
          roles={roles}
        />
        <Field label={t('selfroles.rolesJson')} subtitle={t('selfroles.rolesJsonHint')}>
          <textarea
            className="w-full rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-sunken)] p-3 font-mono text-xs text-white"
            rows={10}
            value={rolesJson}
            onChange={(e) => {
              try {
                set('selfrole_roles', JSON.parse(e.target.value));
              } catch {
                /* keep typing */
              }
            }}
          />
        </Field>
      </Card>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save([...KEYS])}
        onReset={reset}
      />
    </div>
  );
}