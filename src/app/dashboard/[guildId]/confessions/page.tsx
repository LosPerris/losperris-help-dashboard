'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, SaveBar } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';

export default function ConfessionsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="lp-stagger mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-amber-50">Confesiones</h1>
        <p className="mt-1 text-[var(--lp-muted)]">Canal donde se publican las confesiones anónimas.</p>
      </div>
      <Card>
        <ChannelSelect
          label="Canal de confesiones"
          subtitle="¿Dónde quieres publicar las confesiones anónimas?"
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
