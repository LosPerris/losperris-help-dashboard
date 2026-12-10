'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, PageHeader, SaveBar } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';
import { useT } from '@/components/I18nProvider';

export default function ConfessionsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="lp-stagger mx-auto max-w-2xl space-y-6">
      <PageHeader
        kicker={t('confessions.kicker')}
        title={t('confessions.title')}
        description={t('confessions.channelDesc')}
      />
      <Card>
        <ChannelSelect
          label={t('confessions.channel')}
          subtitle={t('confessions.channelHint')}
          value={String(settings.confessions_channel || '')}
          onChange={(v) => set('confessions_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>
      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save(['confessions_channel'])} onReset={reset} />
    </div>
  );
}
