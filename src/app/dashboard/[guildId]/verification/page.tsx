'use client';

import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings, useRoles } from '@/hooks/useGuildSettings';
import {
  Card,
  Field,
  SaveBar,
  inputClass,
  LimitedInput,
  LimitedTextarea,
  OptionCard,
  OptionGrid,
  ColorPicker,
  MessageFormatRow,
} from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { ChannelSelect, RoleSelect } from '@/components/ChannelSelect';
import { DiscordMessagePreview } from '@/components/DiscordPreview';
import { EMBED_COLOR_DEFAULTS, normalizeHex } from '@/lib/guildConfig';

const KEYS = [
  'verification_channel',
  'verification_role',
  'verification_remove_role',
  'verification_provider',
  'verification_title',
  'verification_desc',
  'verification_message_id',
  'verification_color',
  'verification_as_embed',
  'verification_thumbnail',
];

export default function VerificationPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const roles = useRoles(guildId);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const title = String(settings.verification_title || 'Verificación');
  const desc = String(settings.verification_desc || 'Pulsa el botón para verificarte.');
  const color = normalizeHex(String(settings.verification_color || ''), EMBED_COLOR_DEFAULTS.verification_color);
  const asEmbed = settings.verification_as_embed !== false;
  const showThumb = settings.verification_thumbnail !== false;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-amber-50">Verificación</h1>
        <p className="mt-1 text-zinc-400">
          Config persistida en settings. Tras guardar, vuelve a publicar el panel con /verification setup para sincronizar el mensaje, o actualiza el message id.
        </p>
      </div>
      <Card title="Config">
        <ChannelSelect
          label="Canal"
          value={String(settings.verification_channel || '')}
          onChange={(v) => set('verification_channel', v || null)}
          channels={channels}
          types={[0, 5]}
        />
        <RoleSelect
          label="Rol a dar"
          value={String(settings.verification_role || '')}
          onChange={(v) => set('verification_role', v || null)}
          roles={roles}
        />
        <RoleSelect
          label="Rol a quitar"
          value={String(settings.verification_remove_role || '')}
          onChange={(v) => set('verification_remove_role', v || null)}
          roles={roles}
        />
        <Field label="Proveedor captcha" subtitle="Servicio usado para el panel de verificación.">
          <OptionGrid cols={2}>
            <OptionCard
              selected={String(settings.verification_provider || 'cloudflare') === 'cloudflare'}
              onSelect={() => set('verification_provider', 'cloudflare')}
              label="Cloudflare"
              hint="Turnstile / Cookie API"
            />
            <OptionCard
              selected={String(settings.verification_provider || 'cloudflare') === 'google'}
              onSelect={() => set('verification_provider', 'google')}
              label="Google"
              hint="reCAPTCHA vía Cookie API"
            />
          </OptionGrid>
        </Field>
        <Field label="Message ID del panel" hint="Opcional — id del mensaje publicado">
          <input
            className={inputClass}
            value={String(settings.verification_message_id || '')}
            onChange={(e) => set('verification_message_id', e.target.value || null)}
          />
        </Field>
      </Card>
      <Card title="Textos del panel">
        <Field label="Título">
          <LimitedInput
            value={String(settings.verification_title || '')}
            onChange={(v) => set('verification_title', v)}
          />
        </Field>
        <Field label="Descripción">
          <LimitedTextarea
            value={String(settings.verification_desc || '')}
            onChange={(v) => set('verification_desc', v)}
          />
        </Field>
        {asEmbed && (
          <Field label="Color del embed" subtitle="Barra lateral del panel de verificación.">
            <ColorPicker
              value={color}
              fallback={EMBED_COLOR_DEFAULTS.verification_color}
              onChange={(v) => set('verification_color', normalizeHex(v, EMBED_COLOR_DEFAULTS.verification_color))}
            />
          </Field>
        )}
        <div>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
            <div className="text-sm font-semibold text-white">Vista previa</div>
            <MessageFormatRow
              asEmbed={asEmbed}
              onAsEmbed={(v) => set('verification_as_embed', v)}
              thumbnail={showThumb}
              onThumbnail={(v) => set('verification_thumbnail', v)}
            />
          </div>
          <DiscordMessagePreview
            title={title}
            description={desc}
            color={color}
            asEmbed={asEmbed}
            showThumbnail={asEmbed && showThumb}
            buttonLabel="Verificarse"
          />
        </div>
      </Card>
      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save(KEYS)} onReset={reset} />
    </div>
  );
}
