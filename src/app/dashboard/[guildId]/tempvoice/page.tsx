'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, SaveBar } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';

export default function TempVoicePage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-amber-50">Temp voice</h1>
        <p className="mt-1 text-zinc-400">Canal trigger y categoría para salas temporales.</p>
      </div>
      <Card>
        <ChannelSelect
          label="Canal trigger (join-to-create)"
          value={String(settings.temp_voice_trigger || '')}
          onChange={(v) => set('temp_voice_trigger', v || null)}
          channels={channels}
          types={[2]}
        />
        <ChannelSelect
          label="Categoría"
          value={String(settings.temp_voice_category || '')}
          onChange={(v) => set('temp_voice_category', v || null)}
          channels={channels}
          types={[4]}
        />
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
