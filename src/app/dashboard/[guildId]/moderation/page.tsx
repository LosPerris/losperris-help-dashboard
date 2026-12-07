'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Field, Toggle, ToggleGrid, SaveBar, PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';

const ACTIONS: { title: string; publicKey: string; dmKey?: string }[] = [
  { title: 'Ban', publicKey: 'ban_public', dmKey: 'ban_dm' },
  { title: 'Kick', publicKey: 'kick_public', dmKey: 'kick_dm' },
  { title: 'Timeout', publicKey: 'timeout_public', dmKey: 'timeout_dm' },
  { title: 'Unban', publicKey: 'unban_public' },
];

const KEYS = ['mod_public_channel', ...ACTIONS.flatMap((a) => (a.dmKey ? [a.publicKey, a.dmKey] : [a.publicKey]))];

export default function ModerationPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker="Moderación"
        title="Moderación"
        description="Ban, kick, timeout y unban. Cada acción tiene su anuncio en el canal y, si aplica, un mensaje privado."
      />

      <Card title="Canal" description="Aquí se publican ban, kick, timeout y unban.">
        <ChannelSelect
          label="Canal de moderación"
          subtitle="¿Dónde quieres publicar bans, kicks, timeouts y unbans?"
          value={String(settings.mod_public_channel || '')}
          onChange={(v) => set('mod_public_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
      </Card>

      <Card title="Acciones" description="Anuncios en el canal y mensajes privados por cada sanción.">
        <Field
          label="Anuncios y DMs"
          subtitle="¿Qué quieres activar por cada sanción?"
        >
          <ToggleGrid>
            {ACTIONS.flatMap((action) => {
              const items = [
                <Toggle
                  key={action.publicKey}
                  compact
                  label={`${action.title} en el canal`}
                  hint="Anuncio público."
                  checked={Boolean(settings[action.publicKey])}
                  onChange={(v) => set(action.publicKey, v)}
                />,
              ];
              if (action.dmKey) {
                items.push(
                  <Toggle
                    key={action.dmKey}
                    compact
                    label={`DM de ${action.title.toLowerCase()}`}
                    hint="Mensaje privado al usuario."
                    checked={Boolean(settings[action.dmKey])}
                    onChange={(v) => set(action.dmKey!, v)}
                  />
                );
              }
              return items;
            })}
          </ToggleGrid>
        </Field>
      </Card>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save(KEYS)}
        onReset={reset}
      />
    </div>
  );
}
