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

type Ch = { id: string; name: string; type: number };

function channelStatus(
  savedId: string,
  draftId: string,
  channels: Ch[],
  types: number[]
): 'ok' | 'pending' | 'missing' {
  const savedOk = Boolean(savedId && channels.some((c) => c.id === savedId && types.includes(c.type)));
  if (savedOk) return 'ok';
  const draftOk = Boolean(draftId && channels.some((c) => c.id === draftId && types.includes(c.type)));
  if (draftOk) return 'pending';
  return 'missing';
}

function StatusChip({
  label,
  status,
}: {
  label: string;
  status: 'ok' | 'pending' | 'missing';
}) {
  const styles =
    status === 'ok'
      ? 'border-emerald-500/30 bg-emerald-500/10'
      : status === 'pending'
        ? 'border-amber-500/30 bg-amber-500/10'
        : 'border-white/10 bg-[#0a0a0b]';
  const text =
    status === 'ok' ? 'text-emerald-200' : status === 'pending' ? 'text-amber-200' : 'text-zinc-300';
  const value = status === 'ok' ? 'Guardado' : status === 'pending' ? 'Sin guardar' : 'Falta elegir';

  return (
    <div className={`rounded-2xl border px-4 py-3 ${styles}`}>
      <div className="text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">{label}</div>
      <div className={`mt-1 text-sm font-medium ${text}`}>{value}</div>
    </div>
  );
}

export default function TtsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, baseline, set, loading, saving, dirty, message, clearMessage, save, reset, error } =
    useGuildSettings(guildId);
  const channels = useChannels(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const defaultVoice = String(settings.tts_default_voice || 'es-MX-DaliaNeural');
  // Estado = lo persistido en DB (baseline), no el borrador del formulario.
  const textStatus = channelStatus(
    String(baseline.tts_text_channel || ''),
    String(settings.tts_text_channel || ''),
    channels,
    [0, 5]
  );
  const voiceStatus = channelStatus(
    String(baseline.tts_voice_channel || ''),
    String(settings.tts_voice_channel || ''),
    channels,
    [2]
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="TTS"
        description="Text-to-speech: el bot lee en voz el canal de texto configurado cuando alguien usa /tts join."
      />

      <Card title="Estado" description="Refleja lo guardado en el servidor. «Sin guardar» = elegiste canal pero aún no pulsas Guardar.">
        <div className="grid gap-3 sm:grid-cols-2">
          <StatusChip label="Canal de texto" status={textStatus} />
          <StatusChip label="Canal de voz" status={voiceStatus} />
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
