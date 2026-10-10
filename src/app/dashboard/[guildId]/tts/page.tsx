'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import {
  Card,
  Field,
  PageHeader,
  SaveBar,
  OptionCard,
  OptionGrid,
} from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';
import { TTS_VOICES } from '@/lib/guildConfig';

export default function TtsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const defaultVoice = String(settings.tts_default_voice || 'es-MX-DaliaNeural');
  const textId = String(settings.tts_text_channel || '');
  const voiceId = String(settings.tts_voice_channel || '');
  // Solo "Configurado" si el canal existe de verdad en el servidor (no IDs huérfanos).
  const textOk = Boolean(textId && channels.some((c) => c.id === textId && (c.type === 0 || c.type === 5)));
  const voiceOk = Boolean(voiceId && channels.some((c) => c.id === voiceId && c.type === 2));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="TTS"
        description="Text-to-speech: el bot lee en voz el canal de texto configurado cuando alguien usa /tts join."
      />

      <Card title="Estado" description="Ambos canales son obligatorios para que /tts join funcione.">
        <div className="grid gap-3 sm:grid-cols-2">
          <div
            className={`rounded-2xl border px-4 py-3 ${
              textOk ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-white/10 bg-[#0a0a0b]'
            }`}
          >
            <div className="text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">Canal de texto</div>
            <div className={`mt-1 text-sm font-medium ${textOk ? 'text-emerald-200' : 'text-zinc-300'}`}>
              {textOk ? 'Configurado' : 'Falta elegir'}
            </div>
          </div>
          <div
            className={`rounded-2xl border px-4 py-3 ${
              voiceOk ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-white/10 bg-[#0a0a0b]'
            }`}
          >
            <div className="text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">Canal de voz</div>
            <div className={`mt-1 text-sm font-medium ${voiceOk ? 'text-emerald-200' : 'text-zinc-300'}`}>
              {voiceOk ? 'Configurado' : 'Falta elegir'}
            </div>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-zinc-500">
          En Discord: <code className="text-zinc-300">/tts join</code> para conectar,{' '}
          <code className="text-zinc-300">/tts leave</code> para salir. Cada usuario puede elegir su voz con{' '}
          <code className="text-zinc-300">/tts voice</code> o un apodo con{' '}
          <code className="text-zinc-300">/tts nickname</code>.
        </p>
      </Card>

      <Card title="Canales" description="Mensajes del canal de texto se leen en el canal de voz.">
        <ChannelSelect
          label="Canal de texto TTS"
          subtitle="Solo se leen mensajes de este canal."
          value={String(settings.tts_text_channel || '')}
          onChange={(v) => set('tts_text_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
        <ChannelSelect
          label="Canal de voz TTS"
          subtitle="Donde entra el bot al usar /tts join."
          value={String(settings.tts_voice_channel || '')}
          onChange={(v) => set('tts_voice_channel', v || null)}
          channels={channels}
          types={[2]}
        />
      </Card>

      <Card
        title="Voz por defecto"
        description="Se usa cuando el usuario no ha elegido voz con /tts voice."
      >
        <Field label="Voz del servidor" subtitle="Azure Neural · español.">
          <OptionGrid cols={2}>
            {TTS_VOICES.map((v) => (
              <OptionCard
                key={v.id}
                selected={defaultVoice === v.id}
                onSelect={() => set('tts_default_voice', v.id)}
                label={v.label}
                hint={v.hint}
              />
            ))}
          </OptionGrid>
        </Field>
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
