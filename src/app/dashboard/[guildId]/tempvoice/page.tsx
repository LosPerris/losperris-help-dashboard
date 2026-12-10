'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, PageHeader, SaveBar } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';
import { useT } from '@/components/I18nProvider';

export default function TempVoicePage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } =
    useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker={t('tempvoice.kicker')}
        title={t('tempvoice.title')}
        description={t('tempvoice.description')}
      />

      <Card title={t('tempvoice.channels')} description={t('tempvoice.channelsDesc')}>
        <ChannelSelect
          label={t('tempvoice.trigger')}
          subtitle={t('tempvoice.triggerHint')}
          value={String(settings.temp_voice_trigger || '')}
          onChange={(v) => set('temp_voice_trigger', v || null)}
          channels={channels}
          types={[2]}
        />
        <ChannelSelect
          label={t('tempvoice.category')}
          subtitle={t('tempvoice.categoryHint')}
          value={String(settings.temp_voice_category || '')}
          onChange={(v) => set('temp_voice_category', v || null)}
          channels={channels}
          types={[4]}
        />
        <p className="text-sm leading-relaxed text-[var(--lp-muted)]">{t('tempvoice.flowHint')}</p>
      </Card>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save(['temp_voice_trigger', 'temp_voice_category'])}
        onReset={reset}
      />
    </div>
  );
}
