'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings } from '@/hooks/useGuildSettings';
import { Card, Toggle, ToggleGrid, SaveBar, PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect } from '@/components/ChannelSelect';

const TOGGLES: { key: string; label: string; hint?: string }[] = [
  { key: 'mod_public_default', label: 'Público por defecto', hint: 'Canal de mod si no hay otro' },
  { key: 'ban_public', label: 'Ban público', hint: 'Anunciar bans' },
  { key: 'ban_dm', label: 'DM al banear', hint: 'Aviso privado' },
  { key: 'kick_public', label: 'Kick público', hint: 'Anunciar kicks' },
  { key: 'kick_dm', label: 'DM al kickear', hint: 'Aviso privado' },
  { key: 'timeout_public', label: 'Timeout público', hint: 'Anunciar timeouts' },
  { key: 'timeout_dm', label: 'DM al timeout', hint: 'Aviso privado' },
  { key: 'unwarn_public', label: 'Unwarn público', hint: 'Anunciar unwarns' },
  { key: 'unwarn_dm', label: 'DM al unwarn', hint: 'Aviso privado' },
  { key: 'unban_public', label: 'Unban público', hint: 'Anunciar unbans' },
];

export default function ModerationPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Moderación" description="Visibilidad pública y DMs de acciones de moderación." />

      <Card title="Canal público" description="Donde se publican ban/kick/timeout/unban/unwarn.">
        <ChannelSelect
          label="Canal"
          value={String(settings.mod_public_channel || '')}
          onChange={(v) => set('mod_public_channel', v || null)}
          channels={channels}
          types={[0, 5]}
          hint="Los warns usan su propio canal en la sección Advertencias."
        />
      </Card>

      <Card title="Acciones" description="Activa o desactiva cada anuncio / DM.">
        <ToggleGrid>
          {TOGGLES.map((t) => (
            <Toggle
              key={t.key}
              compact
              label={t.label}
              hint={t.hint}
              checked={Boolean(settings[t.key])}
              onChange={(v) => set(t.key, v)}
            />
          ))}
        </ToggleGrid>
      </Card>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save(['mod_public_channel', ...TOGGLES.map((t) => t.key)])}
        onReset={reset}
      />
    </div>
  );
}
