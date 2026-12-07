'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, PageHeader, SaveBar } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';
import { SearchableDropdown } from '@/components/Dropdown';
import { TTS_VOICES } from '@/lib/guildConfig';

export default function TtsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } =
    useGuildSettings(guildId);
  const channels = useChannels(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const defaultVoice = String(settings.tts_default_voice || 'es-MX-DaliaNeural');
  const voice = TTS_VOICES.find((v) => v.id === defaultVoice) || TTS_VOICES[0];

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker="Voz"
        title="TTS"
        description="El bot lee en voz los mensajes del canal de texto cuando alguien usa /tts join."
      />

      <Card
        title="Canales"
        description="Los mensajes del canal de texto se leen en el canal de voz."
      >
        <ChannelSelect
          label="Canal de texto"
          subtitle="¿De qué canal de texto debe leer el bot?"
          value={String(settings.tts_text_channel || '')}
          onChange={(v) => set('tts_text_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
        <ChannelSelect
          label="Canal de voz"
          subtitle="¿En qué canal de voz entra el bot con /tts join?"
          value={String(settings.tts_voice_channel || '')}
          onChange={(v) => set('tts_voice_channel', v || null)}
          channels={channels}
          types={[2]}
        />
        <p className="text-sm leading-relaxed text-[var(--lp-muted)]">
          En Discord: <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[12px] text-[var(--lp-text)]">/tts join</code>{' '}
          para conectar,{' '}
          <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[12px] text-[var(--lp-text)]">/tts leave</code>{' '}
          para salir. Cada usuario puede elegir voz con{' '}
          <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[12px] text-[var(--lp-text)]">/tts voice</code>.
        </p>
      </Card>

      <Card
        title="Voz por defecto"
        description="Se usa cuando el usuario no ha elegido voz con /tts voice."
      >
        <SearchableDropdown
          label="Voz del servidor"
          subtitle="¿Qué voz quieres usar? Azure Neural · español."
          value={voice.id}
          display={voice.label}
          displaySecondary={voice.hint}
          placeholder="Elige una voz"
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
