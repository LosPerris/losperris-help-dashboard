'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import {
  Card,
  Toggle,
  ToggleGrid,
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
  'unwarn_public',
  'unwarn_dm',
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
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Advertencias"
        description="Canal, aviso público, mensaje privado y ban automático al llegar al límite."
      />

      <Card title="Canal" description="Aquí se publican las advertencias y cuando se quita una.">
        <ChannelSelect
          label="Canal de advertencias"
          value={String(settings.warn_channel || '')}
          onChange={(v) => set('warn_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>

      <Card title="Avisos">
        <ToggleGrid>
          <Toggle
            compact
            label="Anunciar advertencia"
            hint="La publica en el canal de arriba."
            checked={Boolean(settings.warn_public)}
            onChange={(v) => set('warn_public', v)}
          />
          <Toggle
            compact
            label="DM al advertir"
            hint="Le escribe al usuario advertido."
            checked={Boolean(settings.warn_dm)}
            onChange={(v) => set('warn_dm', v)}
          />
          <Toggle
            compact
            label="Anunciar al quitar"
            hint="Publica cuando se retira una advertencia."
            checked={Boolean(settings.unwarn_public)}
            onChange={(v) => set('unwarn_public', v)}
          />
          <Toggle
            compact
            label="DM al quitar"
            hint="Le escribe al usuario."
            checked={Boolean(settings.unwarn_dm)}
            onChange={(v) => set('unwarn_dm', v)}
          />
          <Toggle
            compact
            label="Ban automático"
            hint="Banea al llegar al límite."
            checked={autoBan}
            onChange={(v) => set('warn_auto_ban', v)}
          />
        </ToggleGrid>
        {autoBan && (
          <Field label="Número de advertencias" subtitle="Al llegar a este número se banea.">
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
      </Card>

      <p className="text-sm text-zinc-200">
        Textos del aviso y del ban automático en{' '}
        <Link href={`/dashboard/${guildId}/embeds`} className="lp-link">
          Personalización
        </Link>
        .
      </p>

      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save(KEYS)} onReset={reset} />
    </div>
  );
}
