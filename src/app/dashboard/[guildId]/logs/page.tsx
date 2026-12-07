'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Field, Toggle, ToggleGrid, SaveBar, PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';
import { LOG_TOGGLES } from '@/lib/guildConfig';

const LABELS: Record<string, { label: string; hint: string }> = {
  logs_role_add: {
    label: 'Rol añadido',
    hint: 'Alguien recibe un rol.',
  },
  logs_role_remove: {
    label: 'Rol quitado',
    hint: 'A alguien le quitan un rol.',
  },
  logs_message_delete: {
    label: 'Mensaje borrado',
    hint: 'Autor, canal y texto si Discord lo deja ver.',
  },
  logs_message_edit: {
    label: 'Mensaje editado',
    hint: 'Contenido anterior y nuevo.',
  },
  logs_voice_join: {
    label: 'Entrada a voz',
    hint: 'Entra a un canal de voz.',
  },
  logs_voice_leave: {
    label: 'Salida de voz',
    hint: 'Sale de un canal de voz.',
  },
};

export default function LogsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker="Moderación"
        title="Logs"
        description="Canales solo para el staff. Aquí se guarda el historial; los anuncios públicos van en Moderación o Advertencias."
      />

      <Card
        title="Canales"
        description="Dos destinos distintos: eventos del servidor y copia de sanciones."
      >
        <ChannelSelect
          label="Canal de eventos"
          subtitle="¿Dónde quieres publicar roles, mensajes editados/borrados y voz?"
          hint="Sin canal, esos eventos no se envían aunque estén activos."
          value={String(settings.logs_channel || '')}
          onChange={(v) => set('logs_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
        <ChannelSelect
          label="Canal de sanciones"
          subtitle="¿Dónde quieres la copia interna de warns, bans, kicks y timeouts?"
          hint="No es el anuncio público: ese se elige en Moderación / Advertencias."
          value={String(settings.modlogs_channel || '')}
          onChange={(v) => set('modlogs_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>

      <Card
        title="Eventos del servidor"
        description="Qué se registra en el canal de eventos. No afecta al canal de sanciones."
      >
        <Field
          label="Eventos activos"
          subtitle="¿Qué eventos quieres registrar en el canal de eventos?"
        >
          <ToggleGrid>
            {LOG_TOGGLES.map((key) => {
              const meta = LABELS[key] || { label: key, hint: '' };
              return (
                <Toggle
                  key={key}
                  compact
                  label={meta.label}
                  hint={meta.hint}
                  checked={settings[key] !== false}
                  onChange={(v) => set(key, v)}
                />
              );
            })}
          </ToggleGrid>
        </Field>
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
