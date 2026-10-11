'use client';

import Link from 'next/link';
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

  const embedsHref = `/dashboard/${guildId}/embeds`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Verificación"
        description="Cómo funciona el panel: canal, roles y captcha. El aspecto del mensaje se edita en Personalización."
      />

      <Card
        title="Panel"
        description="Dónde se publica y qué roles cambian al completar el captcha."
      >
        <ChannelSelect
          label="Canal"
          subtitle="Canal de texto donde queda el mensaje con el botón Verificarse."
          value={String(settings.verification_channel || '')}
          onChange={(v) => set('verification_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
        <RoleSelect
          label="Rol a dar"
          subtitle="Rol que recibe el miembro al verificarse."
          value={String(settings.verification_role || '')}
          onChange={(v) => set('verification_role', v || null)}
          roles={roles}
        />
        <RoleSelect
          label="Rol a quitar"
          subtitle="Opcional. Por ejemplo un rol de “sin verificar” que se elimina al pasar."
          value={String(settings.verification_remove_role || '')}
          onChange={(v) => set('verification_remove_role', v || null)}
          roles={roles}
        />
      </Card>

      <Card
        title="Captcha"
        description="Proveedor que se abre cuando alguien pulsa Verificarse."
      >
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
      </Card>

      <Card
        title="Mensaje del panel"
        description="Título, descripción, color y si va como embed o texto."
      >
        <p className="text-sm leading-relaxed text-zinc-300">
          Edítalo en{' '}
          <Link href={embedsHref} prefetch={false} className="lp-link">
            Personalización
          </Link>
          , eligiendo el tipo <span className="text-zinc-100">Verificación (panel)</span>. Después vuelve a
          publicar con <code className="text-zinc-200">/verification setup</code> para actualizar el mensaje en Discord.
        </p>
        <Field
          label="ID del mensaje"
          subtitle="Lo rellena el bot al hacer setup. Solo cámbialo si sabes lo que haces."
        >
          <input
            className={inputClass}
            value={String(settings.verification_message_id || '')}
            onChange={(e) => set('verification_message_id', e.target.value || null)}
            placeholder="Automático tras /verification setup"
          />
        </Field>
      </Card>

      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save(KEYS)} onReset={reset} />
    </div>
  );
}
