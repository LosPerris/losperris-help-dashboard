'use client';

import { useParams } from 'next/navigation';
import { useGuildSettings, useRoles } from '@/hooks/useGuildSettings';
import { Card, Field, NumberInput, PageHeader, SaveBar, Toggle } from '@/components/ui';
import { RoleSelect } from '@/components/ChannelSelect';
import { SectionLoader } from '@/components/PageLoader';
import { useT } from '@/components/I18nProvider';

const KEYS = [
  'autorole_enabled',
  'autorole_role',
  'autorole_min_account_days',
  'autorole_delay_seconds',
  'autorole_skip_bots',
] as const;

export default function AutorolePage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const roles = useRoles(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const enabled = settings.autorole_enabled === true;
  const skipBots = settings.autorole_skip_bots !== false;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker={t('autorole.kicker')}
        title={t('autorole.title')}
        description={t('autorole.description')}
      />

      <Card title={t('autorole.status')} description={t('autorole.statusDesc')}>
        <Toggle
          label={t('autorole.enable')}
          hint={t('autorole.enableHint')}
          checked={enabled}
          onChange={(v) => set('autorole_enabled', v)}
        />
        <RoleSelect
          label={t('autorole.role')}
          subtitle={t('autorole.roleHint')}
          value={String(settings.autorole_role || '')}
          onChange={(v) => set('autorole_role', v || null)}
          roles={roles}
        />
      </Card>

      <Card title={t('autorole.conditions')} description={t('autorole.conditionsDesc')}>
        <div className="grid items-stretch gap-5 sm:grid-cols-2">
          <Field inGrid label={t('autorole.minAge')} subtitle={t('autorole.minAgeHint')}>
            <NumberInput
              min={0}
              max={365}
              value={Number(settings.autorole_min_account_days ?? 0)}
              onChange={(n) => set('autorole_min_account_days', n)}
            />
          </Field>
          <Field inGrid label={t('autorole.delay')} subtitle={t('autorole.delayHint')}>
            <NumberInput
              min={0}
              max={600}
              value={Number(settings.autorole_delay_seconds ?? 0)}
              onChange={(n) => set('autorole_delay_seconds', n)}
            />
          </Field>
        </div>
        <Toggle
          label={t('autorole.skipBots')}
          hint={t('autorole.skipBotsHint')}
          checked={skipBots}
          onChange={(v) => set('autorole_skip_bots', v)}
        />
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
