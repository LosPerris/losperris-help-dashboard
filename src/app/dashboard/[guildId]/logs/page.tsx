'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Toggle, ToggleGrid, SaveBar, PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';
import { LOG_TOGGLES } from '@/lib/guildConfig';

const LABELS: Record<string, string> = {
  logs_role_add: 'Rol añadido',
  logs_role_remove: 'Rol quitado',
  logs_message_delete: 'Mensaje borrado',
  logs_message_edit: 'Mensaje editado',
  logs_voice_join: 'Entrada a voz',
  logs_voice_leave: 'Salida de voz',
};

export default function LogsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Logs"
        description="Registro interno. No es el canal donde el bot anuncia bans o advertencias en público."
      />

      <Card title="Canales">
        <ChannelSelect
          label="Eventos del servidor"
          subtitle="Roles, mensajes y entradas o salidas de voz."
          value={String(settings.logs_channel || '')}
          onChange={(v) => set('logs_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
        <ChannelSelect
          label="Historial de sanciones"
          subtitle="Copia interna de warns, bans y kicks. El anuncio público se elige en Moderación o Advertencias."
          value={String(settings.modlogs_channel || '')}
          onChange={(v) => set('modlogs_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>

      <Card title="Eventos">
        <ToggleGrid>
          {LOG_TOGGLES.map((key) => (
            <Toggle
              key={key}
              compact
              label={LABELS[key] || key}
              checked={settings[key] !== false}
              onChange={(v) => set(key, v)}
            />
          ))}
        </ToggleGrid>
      </Card>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save(['logs_channel', 'modlogs_channel', ...LOG_TOGGLES])}
        onReset={reset}
      />
    </div>
  );
}
