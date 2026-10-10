'use client';

import { useParams } from 'next/navigation';
import { useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Toggle, SaveBar, Field, inputClass } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';

export default function AntispamPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const windowSec = Math.round(Number(settings.antispam_window_ms ?? 3000) / 1000);
  const muteMin = Math.round(Number(settings.antispam_mute_duration_ms ?? 300000) / 60000);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-amber-50">Anti-spam</h1>
        <p className="mt-1 text-zinc-400">Límites de mensajes y mute automático.</p>
      </div>
      <Card>
        <Toggle
          label="Activado"
          checked={Boolean(settings.antispam_enabled)}
          onChange={(v) => set('antispam_enabled', v)}
        />
        <Field label="Límite de mensajes (3–20)">
          <input
            type="number"
            className={inputClass}
            min={3}
            max={20}
            value={Number(settings.antispam_msg_limit ?? 5)}
            onChange={(e) => set('antispam_msg_limit', parseInt(e.target.value, 10))}
          />
        </Field>
        <Field label="Ventana (segundos)" hint="Se guarda en ms internamente.">
          <input
            type="number"
            className={inputClass}
            min={1}
            max={15}
            value={windowSec}
            onChange={(e) => set('antispam_window_ms', parseInt(e.target.value, 10) * 1000)}
          />
        </Field>
        <Field label="Avisos antes del mute">
          <input
            type="number"
            className={inputClass}
            min={1}
            max={10}
            value={Number(settings.antispam_warn_threshold ?? 3)}
            onChange={(e) => set('antispam_warn_threshold', parseInt(e.target.value, 10))}
          />
        </Field>
        <Field label="Duración del mute (minutos)">
          <input
            type="number"
            className={inputClass}
            min={1}
            max={60}
            value={muteMin}
            onChange={(e) => set('antispam_mute_duration_ms', parseInt(e.target.value, 10) * 60000)}
          />
        </Field>
      </Card>
      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() =>
          save([
            'antispam_enabled',
            'antispam_msg_limit',
            'antispam_window_ms',
            'antispam_warn_threshold',
            'antispam_mute_duration_ms',
          ])
        }
        onReset={reset}
      />
    </div>
  );
}
