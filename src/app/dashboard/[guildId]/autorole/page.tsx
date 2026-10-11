'use client';

import { useParams } from 'next/navigation';
import { useGuildSettings, useRoles } from '@/hooks/useGuildSettings';
import { Card, Field, NumberInput, PageHeader, SaveBar, Toggle } from '@/components/ui';
import { RoleSelect } from '@/components/ChannelSelect';
import { SectionLoader } from '@/components/PageLoader';

const KEYS = [
  'autorole_enabled',
  'autorole_role',
  'autorole_min_account_days',
  'autorole_delay_seconds',
  'autorole_skip_bots',
] as const;

export default function AutorolePage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const roles = useRoles(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const enabled = settings.autorole_enabled === true;
  const skipBots = settings.autorole_skip_bots !== false;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Autorol"
        description="Da un rol al entrar, solo si se cumplen las condiciones."
      />

      <Card title="Estado" description="Apagado no asigna nada.">
        <Toggle
          label="Activado"
          hint="El rol del bot tiene que estar por encima de este rol."
          checked={enabled}
          onChange={(v) => set('autorole_enabled', v)}
        />
        <RoleSelect
          label="Rol"
          subtitle="Se añade al miembro si pasa las condiciones."
          value={String(settings.autorole_role || '')}
          onChange={(v) => set('autorole_role', v || null)}
          roles={roles}
        />
      </Card>

      <Card title="Condiciones" description="0 en cualquiera de las dos significa sin límite o al instante.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Antigüedad mínima" subtitle="Días desde que se creó la cuenta de Discord. 0 = cualquiera.">
            <NumberInput
              min={0}
              max={365}
              value={Number(settings.autorole_min_account_days ?? 0)}
              onChange={(n) => set('autorole_min_account_days', n)}
            />
          </Field>
          <Field label="Espera" subtitle="Segundos después de entrar antes de dar el rol. Máximo 10 minutos.">
            <NumberInput
              min={0}
              max={600}
              value={Number(settings.autorole_delay_seconds ?? 0)}
              onChange={(n) => set('autorole_delay_seconds', n)}
            />
          </Field>
        </div>
        <Toggle
          label="Ignorar bots"
          hint="Los bots que entren no reciben el rol."
          checked={skipBots}
          onChange={(v) => set('autorole_skip_bots', v)}
        />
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
