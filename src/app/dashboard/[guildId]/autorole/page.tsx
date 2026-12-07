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
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker="Comunidad"
        title="Autorol"
        description="Da un rol al entrar, solo si se cumplen las condiciones."
      />

      <Card title="Estado" description="Apagado no asigna nada.">
        <Toggle
          label="Activar autorol"
          hint="¿Quieres que los nuevos miembros reciban el rol? El rol del bot debe estar por encima."
          checked={enabled}
          onChange={(v) => set('autorole_enabled', v)}
        />
        <RoleSelect
          label="Rol"
          subtitle="¿Qué rol quieres dar a los nuevos miembros?"
          value={String(settings.autorole_role || '')}
          onChange={(v) => set('autorole_role', v || null)}
          roles={roles}
        />
      </Card>

      <Card title="Condiciones" description="0 en cualquiera de las dos significa sin límite o al instante.">
        <div className="grid items-stretch gap-5 sm:grid-cols-2">
          <Field
            inGrid
            label="Antigüedad mínima"
            subtitle="¿Cuántos días debe tener la cuenta? 0 = cualquiera."
          >
            <NumberInput
              min={0}
              max={365}
              value={Number(settings.autorole_min_account_days ?? 0)}
              onChange={(n) => set('autorole_min_account_days', n)}
            />
          </Field>
          <Field
            inGrid
            label="Espera"
            subtitle="¿Cuántos segundos esperar tras entrar? Máximo 10 minutos."
          >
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
          hint="¿Quieres que las cuentas de bot no reciban el rol?"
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
