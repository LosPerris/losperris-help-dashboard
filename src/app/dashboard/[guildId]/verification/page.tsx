'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings, useRoles } from '@/hooks/useGuildSettings';
import {
  Card,
  Field,
  SaveBar,
  inputClass,
  OptionCard,
  OptionGrid,
  PageHeader,
} from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect, RoleSelect } from '@/components/ChannelSelect';

const KEYS = [
  'verification_channel',
  'verification_role',
  'verification_remove_role',
  'verification_provider',
  'verification_message_id',
];

export default function VerificationPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const roles = useRoles(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker="Comunidad"
        title="Verificación"
        description="Canal, roles y captcha del panel de verificación."
      />

      <Card
        title="Panel"
        description="Dónde se publica y qué roles cambian al completar el captcha."
      >
        <ChannelSelect
          label="Canal"
          subtitle="¿Dónde quieres publicar el mensaje con el botón Verificarse?"
          value={String(settings.verification_channel || '')}
          onChange={(v) => set('verification_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
        <RoleSelect
          label="Rol a dar"
          subtitle="¿Qué rol recibe el miembro al verificarse?"
          value={String(settings.verification_role || '')}
          onChange={(v) => set('verification_role', v || null)}
          roles={roles}
        />
        <RoleSelect
          label="Rol a quitar"
          subtitle="¿Quieres quitar algún rol al verificarse? Por ejemplo uno de “sin verificar”."
          value={String(settings.verification_remove_role || '')}
          onChange={(v) => set('verification_remove_role', v || null)}
          roles={roles}
        />
      </Card>

      <Card
        title="Captcha"
        description="Proveedor que se abre cuando alguien pulsa Verificarse."
      >
        <Field label="Proveedor" subtitle="¿Qué captcha quieres usar al verificarse?">
          <OptionGrid cols={2}>
            <OptionCard
              selected={String(settings.verification_provider || 'cloudflare') === 'cloudflare'}
              onSelect={() => set('verification_provider', 'cloudflare')}
              label="Cloudflare"
              hint="Turnstile (recomendado)"
            />
            <OptionCard
              selected={String(settings.verification_provider || 'cloudflare') === 'google'}
              onSelect={() => set('verification_provider', 'google')}
              label="Google"
              hint="reCAPTCHA"
            />
          </OptionGrid>
        </Field>
      </Card>

      <Card
        title="Mensaje existente"
        description="Opcional. Vacío publica un panel nuevo. Con un ID, /verification setup edita ese mensaje."
      >
        <Field
          label="ID del mensaje"
          subtitle="¿Editar un mensaje existente? Copia su ID. Vacío = se crea uno nuevo."
        >
          <input
            className={inputClass}
            value={String(settings.verification_message_id || '')}
            onChange={(e) => set('verification_message_id', e.target.value.replace(/\D/g, '').slice(0, 20) || null)}
            placeholder="Vacío = mensaje nuevo"
            inputMode="numeric"
          />
        </Field>
      </Card>

      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save(KEYS)} onReset={reset} />
    </div>
  );
}
