'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import {
  Card,
  Toggle,
  SaveBar,
  Field,
  inputClass,
  PageHeader,
} from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';

const KEYS = [
  'warn_public',
  'warn_dm',
  'warn_auto_ban',
  'warn_auto_ban_threshold',
  'warn_channel',
];

export default function WarnPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const autoBan = Boolean(settings.warn_auto_ban);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Advertencias"
        description="Comportamiento de /warn: canal, DMs y auto-ban. Los textos se editan en Personalización."
      />
      <Card title="Comportamiento" description="Cómo reacciona el bot al usar /warn.">
        <Toggle label="Warns públicos" checked={Boolean(settings.warn_public)} onChange={(v) => set('warn_public', v)} />
        <Toggle label="DM al advertir" checked={Boolean(settings.warn_dm)} onChange={(v) => set('warn_dm', v)} />
        <Toggle
          label="Auto-ban"
          hint="Ban automático al llegar al umbral de warns."
          checked={autoBan}
          onChange={(v) => set('warn_auto_ban', v)}
        />
        {autoBan && (
          <Field label="Umbral de auto-ban" subtitle="Número de warns antes del ban automático.">
            <input
              type="number"
              min={1}
              max={50}
              className={inputClass}
              value={Number(settings.warn_auto_ban_threshold ?? 3)}
              onChange={(e) => set('warn_auto_ban_threshold', parseInt(e.target.value, 10) || 3)}
            />
          </Field>
        )}
        <ChannelSelect
          label="Canal de warns"
          value={String(settings.warn_channel || '')}
          onChange={(v) => set('warn_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>

      <p className="text-sm text-zinc-500">
        Textos del warn, auto-ban y formato del mensaje →{' '}
        <Link href={`/dashboard/${guildId}/embeds`} className="text-zinc-300 underline-offset-2 hover:text-white hover:underline">
          Personalización
        </Link>
        .
      </p>

      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save(KEYS)} onReset={reset} />
    </div>
  );
}
