'use client';

import { useParams } from 'next/navigation';
import { useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Toggle, SaveBar, Field, NumberInput, PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';

const KEYS = [
  'antispam_enabled',
  'antispam_msg_limit',
  'antispam_window_ms',
  'antispam_warn_threshold',
  'antispam_mute_duration_ms',
] as const;

export default function AntispamPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const enabled = Boolean(settings.antispam_enabled);
  const windowSec = Math.round(Number(settings.antispam_window_ms ?? 3000) / 1000);
  const muteMin = Math.round(Number(settings.antispam_mute_duration_ms ?? 300000) / 60000);

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker="Protección"
        title="Anti-spam"
        description="Detecta flood de mensajes y aplica mute automático tras varios avisos."
      />

      <Card
        title="Estado"
        description="Activa o desactiva el anti-spam en este servidor."
      >
        <Toggle
          label="Activar anti-spam"
          hint="¿Quieres detectar flood de mensajes en este servidor?"
          checked={enabled}
          onChange={(v) => set('antispam_enabled', v)}
        />
      </Card>

      <Card
        title="Límites"
        description="Cuántos mensajes en cuánto tiempo cuentan como spam, y qué castigo aplicar."
      >
        <div className="grid items-stretch gap-5 sm:grid-cols-2">
          <Field
            inGrid
            label="Límite de mensajes"
            subtitle="¿Cuántos mensajes se permiten? Entre 3 y 20."
          >
            <NumberInput
              min={3}
              max={20}
              value={Number(settings.antispam_msg_limit ?? 5)}
              onChange={(n) => set('antispam_msg_limit', n)}
            />
          </Field>
          <Field
            inGrid
            label="Ventana (segundos)"
            subtitle="¿En cuántos segundos se cuentan? Entre 1 y 15."
          >
            <NumberInput
              min={1}
              max={15}
              value={windowSec}
              onChange={(n) => set('antispam_window_ms', n * 1000)}
            />
          </Field>
          <Field
            inGrid
            label="Avisos antes del mute"
            subtitle="¿Cuántas veces avisa antes de mutear?"
          >
            <NumberInput
              min={1}
              max={10}
              value={Number(settings.antispam_warn_threshold ?? 3)}
              onChange={(n) => set('antispam_warn_threshold', n)}
            />
          </Field>
          <Field
            inGrid
            label="Duración del mute (minutos)"
            subtitle="¿Cuántos minutos dura el mute?"
          >
            <NumberInput
              min={1}
              max={60}
              value={muteMin}
              onChange={(n) => set('antispam_mute_duration_ms', n * 60000)}
            />
          </Field>
        </div>
      </Card>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save([...KEYS])}
        onReset={reset}
      />
    </div>
  );
}
