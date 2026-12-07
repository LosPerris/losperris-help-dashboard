'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, PageHeader, SaveBar } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';

export default function TempVoicePage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } =
    useGuildSettings(guildId);
  const channels = useChannels(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker="Voz"
        title="Temp voice"
        description="Salas de voz temporales: al entrar al canal trigger se crea una sala en la categoría."
      />

      <Card
        title="Canales"
        description="Configura el join-to-create y dónde aparecen las salas nuevas."
      >
        <ChannelSelect
          label="Canal trigger"
          subtitle="¿A qué canal de voz entras para crear una sala temporal?"
          value={String(settings.temp_voice_trigger || '')}
          onChange={(v) => set('temp_voice_trigger', v || null)}
          channels={channels}
          types={[2]}
        />
        <ChannelSelect
          label="Categoría"
          subtitle="¿En qué categoría quieres que se creen las salas nuevas?"
          value={String(settings.temp_voice_category || '')}
          onChange={(v) => set('temp_voice_category', v || null)}
          channels={channels}
          types={[4]}
        />
        <p className="text-sm leading-relaxed text-[var(--lp-muted)]">
          Flujo: un miembro entra al trigger → el bot crea una sala en la categoría → al vaciarse, se elimina.
        </p>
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
