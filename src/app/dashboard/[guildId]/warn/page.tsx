'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import {
  Card,
  HintLink,
  Toggle,
  ToggleGrid,
  SaveBar,
  Field,
  NumberInput,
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
  const embedsHref = `/dashboard/${guildId}/custom`;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker="Moderación"
        title="Advertencias"
        description="Canal, avisos públicos/privados y ban automático al llegar al límite."
      />

      <Card
        title="Canal"
        description="Donde se publican las advertencias y cuando se quita una (si el anuncio está activo)."
      >
        <ChannelSelect
          label="Canal de advertencias"
          subtitle="¿Dónde quieres publicar las advertencias?"
          value={String(settings.warn_channel || '')}
          onChange={(v) => set('warn_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>

      <Card
        title="Avisos"
        description="Qué se anuncia en el canal y qué se manda por DM al advertir o quitar."
      >
        <Field label="Avisos activos" subtitle="¿Qué avisos quieres activar?">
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
          </ToggleGrid>
        </Field>
        <HintLink
          href={embedsHref}
          description="El título, la descripción, el color y las partes del embed se editan en"
          action="Personalización"
        />
      </Card>

      <Card
        title="Ban automático"
        description="Si está activo, al llegar al número de advertencias el bot banea al usuario."
      >
        <Toggle
          label="Ban automático"
          hint="¿Quieres banear al llegar al límite de advertencias?"
          checked={autoBan}
          onChange={(v) => set('warn_auto_ban', v)}
        />
        {autoBan && (
          <Field
            label="Número de advertencias"
            subtitle="¿Tras cuántas advertencias se aplica el ban automático?"
          >
            <NumberInput
              min={1}
              max={50}
              value={Number(settings.warn_auto_ban_threshold ?? 3)}
              onChange={(n) => set('warn_auto_ban_threshold', n)}
            />
          </Field>
        )}
        <HintLink
          href={embedsHref}
          description="El aviso privado y el del canal del ban automático se editan en"
          action="Personalización"
        />
      </Card>

      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save(KEYS)} onReset={reset} />
    </div>
  );
}
