'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, PageHeader, SaveBar, Toggle } from '@/components/ui';
import { ChannelSelect } from '@/components/ChannelSelect';
import { SectionLoader } from '@/components/PageLoader';
import { useT } from '@/components/I18nProvider';

const KEYS = ['suggestions_enabled', 'suggestions_channel'] as const;

export default function SuggestionsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const enabled = settings.suggestions_enabled === true;

  return (
    <div className="lp-stagger mx-auto max-w-2xl space-y-6">
      <PageHeader
        kicker={t('suggestionsPage.kicker')}
        title={t('suggestionsPage.title')}
        description={t('suggestionsPage.description')}
      />

      <Card title={t('suggestionsPage.status')} description={t('suggestionsPage.statusDesc')}>
        <Toggle
          label={t('suggestionsPage.enable')}
          hint={t('suggestionsPage.enableHint')}
          checked={enabled}
          onChange={(v) => set('suggestions_enabled', v)}
        />
        <ChannelSelect
          label={t('suggestionsPage.channel')}
          subtitle={t('suggestionsPage.channelHint')}
          value={String(settings.suggestions_channel || '')}
          onChange={(v) => set('suggestions_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>

      <Card title={t('suggestionsPage.usage')} description={t('suggestionsPage.usageDesc')}>
        <p className="text-sm text-[var(--lp-muted)]">{t('suggestionsPage.usageBody')}</p>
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