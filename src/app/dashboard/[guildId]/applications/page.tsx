'use client';

import { useParams } from 'next/navigation';
import { useGuildSettings, useRoles, useChannels } from '@/hooks/useGuildSettings';
import { Card, PageHeader, SaveBar, Toggle } from '@/components/ui';
import { ChannelSelect, RoleSelect } from '@/components/ChannelSelect';
import { SectionLoader } from '@/components/PageLoader';
import { useT } from '@/components/I18nProvider';

const KEYS = [
  'applications_enabled',
  'applications_channel',
  'applications_role',
] as const;

export default function ApplicationsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } =
    useGuildSettings(guildId);
  const roles = useRoles(guildId);
  const channels = useChannels(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const enabled = settings.applications_enabled === true;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker={t('applications.kicker')}
        title={t('applications.title')}
        description={t('applications.description')}
      />

      <Card title={t('applications.status')} description={t('applications.statusDesc')}>
        <Toggle
          label={t('applications.enable')}
          hint={t('applications.enableHint')}
          checked={enabled}
          onChange={(v) => set('applications_enabled', v)}
        />
        <ChannelSelect
          label={t('applications.channel')}
          subtitle={t('applications.channelHint')}
          value={String(settings.applications_channel || '')}
          onChange={(v) => set('applications_channel', v || null)}
          channels={channels}
        />
        <RoleSelect
          label={t('applications.role')}
          subtitle={t('applications.roleHint')}
          value={String(settings.applications_role || '')}
          onChange={(v) => set('applications_role', v || null)}
          roles={roles}
        />
      </Card>

      <p className="text-sm text-[var(--lp-muted)]">{t('applications.discordHint')}</p>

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