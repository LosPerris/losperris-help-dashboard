'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useChannels, useGuildSettings, useRoles } from '@/hooks/useGuildSettings';
import {
  Card,
  Field,
  SaveBar,
  PageHeader,
  MessageFormatTabs,
  LIMITS,
} from '@/components/ui';
import { EmbedForm, PlainMessageEditor } from '@/components/EmbedBuilder';
import { SectionLoader } from '@/components/PageLoader';
import { DiscordMessagePreview, moderationPreviewFields } from '@/components/DiscordPreview';
import { SearchableDropdown } from '@/components/Dropdown';
import { EMBED_COLOR_DEFAULTS, EMBED_EDITOR_FIELDS, normalizeHex } from '@/lib/guildConfig';

type EmbedKey = (typeof EMBED_EDITOR_FIELDS)[number]['key'];
type EmbedField = (typeof EMBED_EDITOR_FIELDS)[number];

const AUTO_BAN_KEYS = new Set<EmbedKey>(['auto_ban', 'auto_ban_public']);

const SUBTITLES: Record<string, string> = {
  warn: 'Embed público cuando alguien recibe una advertencia.',
  ban: 'Mensaje público al banear a un miembro.',
  ban_dm: 'Mensaje privado que recibe el usuario al ser baneado.',
  kick: 'Mensaje público al expulsar a un miembro.',
  kick_dm: 'Mensaje privado que recibe el usuario al ser expulsado.',
  timeout: 'Mensaje público al aplicar un timeout.',
  timeout_dm: 'Mensaje privado con el detalle del timeout.',
  unwarn: 'Embed público al quitar una advertencia.',
  unwarn_dm: 'Mensaje privado al retirar una advertencia.',
  unban: 'Mensaje público al desbanear.',
  auto_ban: 'DM automático al alcanzar el umbral de warns.',
  auto_ban_public: 'Mensaje en el canal al alcanzar el umbral de warns.',
  verification: 'Panel del módulo Verificación: texto, color, thumbnail, footer editable e imagen.',
};

const GROUPS: { id: string; label: string; keys: EmbedKey[] }[] = [
  {
    id: 'public',
    label: 'Público (canal)',
    keys: ['warn', 'ban', 'kick', 'timeout', 'unwarn', 'unban', 'auto_ban_public'],
  },
  {
    id: 'dm',
    label: 'Privado (DM)',
    keys: ['ban_dm', 'kick_dm', 'timeout_dm', 'unwarn_dm', 'auto_ban'],
  },
  {
    id: 'modules',
    label: 'Módulos',
    keys: ['verification'],
  },
];

function previewKind(key: string) {
  if (key === 'auto_ban_public' || key.startsWith('ban')) return 'ban';
  if (key.startsWith('kick')) return 'kick';
  if (key.startsWith('timeout')) return 'timeout';
  if (key.startsWith('unwarn')) return 'unwarn';
  if (key.startsWith('unban')) return 'unban';
  if (key === 'warn') return 'warn';
  return '';
}

function safeImageUrl(raw: string) {
  try {
    const url = new URL(raw.trim());
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    /* fallback below */
  }
  return '/back.png';
}

function groupOf(key: EmbedKey) {
  return GROUPS.find((g) => g.keys.includes(key))?.label || 'Otros';
}

function TypeIcon({ kind }: { kind: string }) {
  const common = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, 'aria-hidden': true as const };
  if (kind === 'ban' || kind === 'auto_ban') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8" />
        <path d="M7.5 7.5l9 9" />
      </svg>
    );
  }
  if (kind === 'kick') {
    return (
      <svg {...common}>
        <path d="M10 7V5a2 2 0 0 1 2-2h7v18h-7a2 2 0 0 1-2-2v-2" />
        <path d="M15 12H3m0 0l3-3m-3 3l3 3" />
      </svg>
    );
  }
  if (kind === 'timeout') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4l2.5 2" />
      </svg>
    );
  }
  if (kind === 'unwarn' || kind === 'unban') {
    return (
      <svg {...common}>
        <path d="M20 6L9 17l-5-5" />
      </svg>
    );
  }
  if (kind === 'verification') {
    return (
      <svg {...common}>
        <path d="M12 3 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-3z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M12 3l1.6 4.6L18.5 9 13.6 10.4 12 15l-1.6-4.6L5.5 9l4.9-1.4L12 3z" />
      <path d="M18 14l.6 1.6L20.5 16l-1.9.6L18 18.5l-.6-1.9L15.5 16l1.9-.4L18 14z" />
    </svg>
  );
}

function MessageTypeSelect({
  value,
  onChange,
  fields,
}: {
  value: EmbedKey;
  onChange: (v: EmbedKey) => void;
  fields: readonly EmbedField[];
}) {
  const current = fields.find((f) => f.key === value) || fields[0];
  return (
    <SearchableDropdown
      label="Tipo de mensaje"
      subtitle="¿Qué mensaje quieres editar? Público o DM privado."
      value={value}
      display={current.label}
      leading={
        <span className="text-white">
          <TypeIcon kind={current.key} />
        </span>
      }
      placeholder="Elige tipo"
      searchPlaceholder="Buscar tipo…"
      onChange={(v) => onChange(v as EmbedKey)}
      options={fields.map((f) => ({
        id: f.key,
        primary: f.label,
        secondary: SUBTITLES[f.key],
        group: groupOf(f.key),
        icon: (
          <span className="text-white">
            <TypeIcon kind={f.key} />
          </span>
        ),
      }))}
    />
  );
}

export default function EmbedsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const roles = useRoles(guildId);
  const [active, setActive] = useState<EmbedKey>(EMBED_EDITOR_FIELDS[0].key);

  const autoBanEnabled = Boolean(settings.warn_auto_ban);

  const availableFields = useMemo(() => {
    if (autoBanEnabled) return EMBED_EDITOR_FIELDS;
    return EMBED_EDITOR_FIELDS.filter((f) => !AUTO_BAN_KEYS.has(f.key));
  }, [autoBanEnabled]);

  useEffect(() => {
    if (!availableFields.some((f) => f.key === active)) {
      setActive(availableFields[0]?.key || 'warn');
    }
  }, [availableFields, active]);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const field = availableFields.find((f) => f.key === active) || availableFields[0];
  const noTitle = 'noTitle' in field && Boolean(field.noTitle);
  const stylePrefix = field.stylePrefix;
  const asEmbedKey = `${stylePrefix}_as_embed`;
  const thumbnailKey = `${stylePrefix}_thumbnail`;
  const footerTextKey = `${stylePrefix}_footer_text`;
  const footerIconKey = `${stylePrefix}_footer_icon`;
  const footerContentKey = `${stylePrefix}_footer`;
  const imageKey = `${stylePrefix}_image`;
  const imageUrlKey = `${stylePrefix}_image_url`;
  const asEmbed = settings[asEmbedKey] !== false;
  const showThumb = settings[thumbnailKey] !== false;
  const showFooterText = settings[footerTextKey] !== false;
  const showFooterIcon = settings[footerIconKey] !== false;
  const footerContent = String(settings[footerContentKey] || '');
  const showImage = settings[imageKey] === true;
  const imageUrl = String(settings[imageUrlKey] || '');
  const title = field.titleKey ? String(settings[field.titleKey] || '') : '';
  const desc = String(settings[field.descKey] || '');
  const color = normalizeHex(
    String(settings[field.colorKey] || ''),
    EMBED_COLOR_DEFAULTS[field.colorKey] || '#ff6b00'
  );
  const previewTitle = noTitle ? '' : title || `(default) ${field.label}`;
  const previewDesc = desc || 'Texto por defecto del bot / i18n';
  const isDm = field.key.includes('_dm') || field.key === 'auto_ban';
  const isVerification = field.key === 'verification';
  const kind = previewKind(field.key);
  const fields =
    isDm || field.key === 'auto_ban_public' || isVerification ? undefined : moderationPreviewFields(kind);
  const keys = availableFields.flatMap((f) =>
    [
      f.titleKey,
      f.descKey,
      f.colorKey,
      `${f.stylePrefix}_as_embed`,
      `${f.stylePrefix}_thumbnail`,
      `${f.stylePrefix}_footer_text`,
      `${f.stylePrefix}_footer_icon`,
      `${f.stylePrefix}_footer`,
      `${f.stylePrefix}_image`,
      `${f.stylePrefix}_image_url`,
    ].filter(Boolean)
  );

  const defaultFooterPreview = isVerification
    ? 'Requiere Cloudflare'
    : asEmbed && !isDm && !noTitle
      ? 'Moderador: Moderador#0001'
      : undefined;
  const previewFooter = footerContent.trim() || defaultFooterPreview;

  return (
    <div className="lp-stagger mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Embeds y textos"
        description="Textos y formato de avisos de moderación y del panel de verificación. Canales y comportamiento se configuran en cada módulo."
      />

      <p className="text-sm text-[var(--lp-muted)]">
        Anuncios y reglas en{' '}
        <Link href={`/dashboard/${guildId}/templates`} prefetch={false} className="lp-link">
          Plantillas
        </Link>
        . Canal y roles de verificación en{' '}
        <Link href={`/dashboard/${guildId}/verification`} prefetch={false} className="lp-link">
          Verificación
        </Link>
        .
      </p>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(420px,520px)]">
        <Card title={field.label} description={SUBTITLES[field.key] || 'Personaliza este mensaje.'}>
          <div className="space-y-5">
            <MessageTypeSelect value={field.key} onChange={setActive} fields={availableFields} />

            <Field
              label="Estilo del mensaje"
              subtitle="¿Cómo quieres que se vea? Texto simple o embed personalizado."
            >
              <MessageFormatTabs asEmbed={asEmbed} onAsEmbed={(v) => set(asEmbedKey, v)} />
            </Field>
          </div>

          {!asEmbed ? (
            <div className="mt-2 border-t border-[var(--lp-border)] pt-6">
              <Field label="Mensaje" subtitle="¿Qué texto quieres enviar? Usa los iconos para emoji, menciones y variables.">
                <PlainMessageEditor
                  value={desc}
                  onChange={(v) => set(field.descKey, v)}
                  vars={field.vars}
                  channels={channels}
                  roles={roles}
                  placeholder="Dejar vacío para default"
                />
                <p className="mt-1 text-right text-[11px] text-[var(--lp-muted)]">
                  {desc.length}/{LIMITS.description}
                </p>
              </Field>
            </div>
          ) : (
            <EmbedForm
              color={color}
              colorFallback={EMBED_COLOR_DEFAULTS[field.colorKey]}
              onColor={(v) => set(field.colorKey, normalizeHex(v, EMBED_COLOR_DEFAULTS[field.colorKey]))}
              title={title}
              onTitle={(v) => field.titleKey && set(field.titleKey, v)}
              hideTitle={noTitle}
              description={desc}
              onDescription={(v) => set(field.descKey, v)}
              vars={field.vars}
              channels={channels}
              roles={roles}
              showThumbnail={showThumb}
              onThumbnail={(v) => set(thumbnailKey, v)}
              showFooterText={showFooterText}
              onFooterText={(v) => set(footerTextKey, v)}
              footerTextValue={footerContent}
              onFooterTextValue={(v) => set(footerContentKey, v)}
              showFooterIcon={showFooterIcon}
              onFooterIcon={(v) => set(footerIconKey, v)}
              showImage={showImage}
              onShowImage={(v) => set(imageKey, v)}
              imageUrl={imageUrl}
              onImageUrl={(v) => set(imageUrlKey, v)}
              parts={{ thumbnail: true, footer: true, image: true }}
              appearanceHint="Color de la barra lateral del embed."
            />
          )}
        </Card>

        <aside className="order-first lg:order-none lg:sticky lg:top-4 lg:self-start">
          <div className="rounded-2xl border border-[var(--lp-border)] bg-lp-sunken p-4">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <div className="text-[12px] font-semibold tracking-[0.06em] text-[var(--lp-text)] uppercase">
                Vista previa
              </div>
              <span className="text-[11px] text-[var(--lp-muted)]">En vivo</span>
            </div>
            <div className="max-h-[min(70vh,640px)] overflow-y-auto overscroll-contain pr-0.5">
            <DiscordMessagePreview
              title={asEmbed ? previewTitle : ''}
              description={previewDesc}
              color={color}
              fields={asEmbed ? fields : undefined}
              asEmbed={asEmbed}
              showThumbnail={asEmbed && showThumb}
              footer={previewFooter}
              showFooterText={asEmbed && showFooterText}
              showFooterIcon={asEmbed && showFooterIcon}
              imageUrl={asEmbed && showImage ? safeImageUrl(imageUrl) : undefined}
              buttonLabel={isVerification ? 'Verificarse' : undefined}
            />
            </div>
          </div>
        </aside>
      </div>

      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save([...keys])} onReset={reset} />
    </div>
  );
}
