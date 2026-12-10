'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, PageHeader, SaveBar } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';
import { SearchableDropdown } from '@/components/Dropdown';
import { TTS_VOICES } from '@/lib/guildConfig';
import { useT } from '@/components/I18nProvider';

export default function TtsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } =
    useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const t = useT();

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const defaultVoice = String(settings.tts_default_voice || 'es-MX-DaliaNeural');
  const voice = TTS_VOICES.find((v) => v.id === defaultVoice) || TTS_VOICES[0];

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker={t('tts.kicker')}
        title={t('tts.title')}
        description={t('tts.description')}
      />

      <Card title={t('tts.channels')} description={t('tts.channelsDesc')}>
        <ChannelSelect
          label={t('tts.textChannel')}
          subtitle={t('tts.textChannelHint')}
          value={String(settings.tts_text_channel || '')}
          onChange={(v) => set('tts_text_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
        <ChannelSelect
          label={t('tts.voiceChannel')}
          subtitle={t('tts.voiceChannelHint')}
          value={String(settings.tts_voice_channel || '')}
          onChange={(v) => set('tts_voice_channel', v || null)}
          channels={channels}
          types={[2]}
        />
        <p className="text-sm leading-relaxed text-[var(--lp-muted)]">
          {t('tts.commandsBefore')}{' '}
          <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[12px] text-[var(--lp-text)]">/tts join</code>{' '}
          {t('tts.commandsJoin')}{' '}
          <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[12px] text-[var(--lp-text)]">/tts leave</code>{' '}
          {t('tts.commandsLeave')}{' '}
          <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[12px] text-[var(--lp-text)]">/tts voice</code>
          {t('tts.commandsAfter')}
        </p>
      </Card>

      <Card title={t('tts.defaultVoice')} description={t('tts.defaultVoiceDesc')}>
        <SearchableDropdown
          label={t('tts.voiceLabel')}
          subtitle={t('tts.voiceHint')}
          value={voice.id}
          display={voice.label}
          displaySecondary={voice.hint}
          placeholder={t('tts.voicePlaceholder')}
          searchable={false}
          options={TTS_VOICES.map((v) => ({ id: v.id, primary: v.label, secondary: v.hint }))}
          onChange={(id) => set('tts_default_voice', id)}
        />
      </Card>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save(['tts_text_channel', 'tts_voice_channel', 'tts_default_voice'])}
        onReset={reset}
      />
    </div>
  );
}
