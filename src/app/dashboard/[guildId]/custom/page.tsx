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
  inlineLinkClass,
} from '@/components/ui';
import { EmbedForm, PlainMessageEditor } from '@/components/EmbedBuilder';
import { SectionLoader } from '@/components/PageLoader';
import { DiscordMessagePreview, moderationPreviewFields } from '@/components/DiscordPreview';
import { SearchableDropdown } from '@/components/Dropdown';
import { EMBED_COLOR_DEFAULTS, EMBED_EDITOR_FIELDS, normalizeHex } from '@/lib/guildConfig';
import { DEFAULT_PANEL_COLOR } from '@/lib/tickets';
import { defaultFooterIcon, defaultMessageText, defaultThumbnail, fillPreviewVars } from '@/lib/messageDefaults';
import { VarsHelpButton } from '@/components/VarsHelpModal';
import { iconVarsFor, resolveMediaUrl, textVarsFor, type IconUrlMap } from '@/lib/messageVars';
import { useCurrentGuild } from '@/components/GuildContext';
import { cachedFetchJson } from '@/lib/clientCache';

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
  ticket_welcome: 'Mensaje que el bot envía al abrir un ticket. El color es el del panel.',
  ticket_claimed: 'Aviso en el canal del ticket cuando un staff lo reclama.',
  ticket_claimed_dm: 'DM que recibe el usuario cuando un staff reclama su ticket.',
  ticket_paused: 'Aviso cuando el staff pausa el ticket y el usuario ya no puede escribir.',
  ticket_resumed: 'Aviso cuando el staff reanuda el ticket.',
  ticket_closing: 'Aviso antes de borrar el canal al cerrar el ticket.',
};

const TICKET_PREVIEW: Record<string, { fields?: { name: string; value: string; inline?: boolean }[]; footer?: string }> = {
  ticket_claimed: {
    fields: [{ name: 'Estado', value: 'En proceso de atención', inline: true }],
    footer: 'LosPerris - Atendido por staff',
  },
  ticket_claimed_dm: {
    fields: [
      { name: '👤 Staff a cargo', value: 'staff#0001' },
      { name: '📝 Instrucciones', value: 'Por favor espera sus indicaciones en el canal del ticket.' },
    ],
  },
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
  {
    id: 'tickets',
    label: 'Tickets',
    keys: ['ticket_welcome', 'ticket_claimed', 'ticket_claimed_dm', 'ticket_paused', 'ticket_resumed', 'ticket_closing'],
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
  if (kind.startsWith('ticket')) {
    return (
      <svg {...common}>
        <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V7z" />
        <path d="M14 5v12" strokeDasharray="2 2" />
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
      subtitle="Elige el aviso que quieres personalizar."
      value={value}
      display={current.label}
      leading={
        <span className="text-white">
          <TypeIcon kind={current.key} />
        </span>
      }
      placeholder="Elige un mensaje"
      searchPlaceholder="Buscar mensaje…"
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
  const currentGuild = useCurrentGuild();
  const [active, setActive] = useState<EmbedKey>(EMBED_EDITOR_FIELDS[0].key);
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    cachedFetchJson<{ user: { avatarUrl?: string | null } | null }>('/api/auth/me', 300_000)
      .then((data) => {
        if (!cancelled) setUserAvatarUrl(data.user?.avatarUrl || null);
      })
      .catch(() => {
        if (!cancelled) setUserAvatarUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
  const thumbnailUrlKey = `${stylePrefix}_thumbnail_url`;
  const footerTextKey = `${stylePrefix}_footer_text`;
  const footerIconKey = `${stylePrefix}_footer_icon`;
  const footerContentKey = `${stylePrefix}_footer`;
  const imageKey = `${stylePrefix}_image`;
  const imageUrlKey = `${stylePrefix}_image_url`;
  const authorKey = `${stylePrefix}_author`;
  const authorNameKey = `${stylePrefix}_author_name`;
  const authorUrlKey = `${stylePrefix}_author_url`;
  const authorIconUrlKey = `${stylePrefix}_author_icon_url`;
  const footerIconUrlKey = `${stylePrefix}_footer_icon_url`;
  const timestampKey = `${stylePrefix}_timestamp`;
  const timestampValueKey = `${stylePrefix}_timestamp_value`;
  const asEmbed = settings[asEmbedKey] !== false;
  // Valor guardado (string, aunque sea "") = lo que hay en el campo; "" = no se envía.
  // Sin configurar (null/undefined) = el valor por defecto del bot, ya escrito en el campo.
  const val = (key: string, def: string) => (typeof settings[key] === 'string' ? String(settings[key]) : def);
  const defaults = defaultMessageText(field.key, settings.guild_language, {
    verificationProvider: settings.verification_provider,
  });
  const thumbnailUrl = val(thumbnailUrlKey, settings[thumbnailKey] === false ? '' : defaultThumbnail(field.key));
  const showThumb = Boolean(thumbnailUrl.trim());
  const footerContent = val(footerContentKey, settings[footerTextKey] === false ? '' : defaults.footer);
  const showFooterText = Boolean(footerContent.trim());
  const footerIconUrl = val(footerIconUrlKey, settings[footerIconKey] === false ? '' : defaultFooterIcon(field.key));
  const showFooterIcon = Boolean(footerIconUrl.trim());
  const imageUrl = val(imageUrlKey, settings[imageKey] === true ? '{{icon_banner}}' : '');
  const showImage = Boolean(imageUrl.trim());
  const authorName = val(authorNameKey, settings[authorKey] === true ? '{{guild}}' : '');
  const authorUrl = String(settings[authorUrlKey] || '');
  // Sin autor: icono vacío. Configs antiguos con autor activado: {{icon_server}} (igual que el bot).
  const defaultAuthorIcon = settings[authorKey] === true ? '{{icon_server}}' : '';
  const authorIconUrl = val(authorIconUrlKey, defaultAuthorIcon);
  const showAuthor = Boolean(authorName.trim());
  const timestampValue = String(settings[timestampValueKey] || '');
  const showTimestamp =
    Boolean(timestampValue.trim()) ||
    (settings[timestampValueKey] == null && Boolean(settings[timestampKey]));
  const title = field.titleKey ? val(field.titleKey, defaults.title) : '';
  const desc = val(field.descKey, defaults.desc);
  const isWelcome = field.key === 'ticket_welcome';
  const ticketPreview = TICKET_PREVIEW[field.key];
  const isTicket = field.key.startsWith('ticket_');
  const color = isWelcome
    ? DEFAULT_PANEL_COLOR
    : normalizeHex(String(settings[field.colorKey] || ''), EMBED_COLOR_DEFAULTS[field.colorKey] || '#ff6b00');
  const guildName = currentGuild?.name || 'Servidor';
  const guildIcon = currentGuild?.iconUrl || null;
  // Ejemplo en preview: servidor = icono del guild; user/mod = tu avatar
  const iconMap: IconUrlMap = {
    icon_server: guildIcon,
    icon_user: userAvatarUrl,
    icon_moderator: userAvatarUrl,
    icon_staff: userAvatarUrl,
    icon_claimer: userAvatarUrl,
    icon_staff_role: null,
  };
  const previewTitle = noTitle ? '' : fillPreviewVars(title, guildName);
  const previewDesc = fillPreviewVars(desc, guildName);
  const isDm = field.key.includes('_dm') || field.key === 'auto_ban';
  const isVerification = field.key === 'verification';
  const kind = previewKind(field.key);
  const fields = isTicket
    ? ticketPreview?.fields
    : isDm || field.key === 'auto_ban_public' || isVerification
      ? undefined
      : moderationPreviewFields(kind);
  const keys = availableFields.flatMap((f) =>
    [
      f.titleKey,
      f.descKey,
      f.colorKey,
      `${f.stylePrefix}_as_embed`,
      `${f.stylePrefix}_thumbnail`,
      `${f.stylePrefix}_thumbnail_url`,
      `${f.stylePrefix}_footer_text`,
      `${f.stylePrefix}_footer_icon`,
      `${f.stylePrefix}_footer`,
      `${f.stylePrefix}_footer_icon_url`,
      `${f.stylePrefix}_image`,
      `${f.stylePrefix}_image_url`,
      `${f.stylePrefix}_author`,
      `${f.stylePrefix}_author_name`,
      `${f.stylePrefix}_author_url`,
      `${f.stylePrefix}_author_icon_url`,
      `${f.stylePrefix}_timestamp`,
      `${f.stylePrefix}_timestamp_value`,
    ].filter(Boolean)
  );

  const previewFooter = fillPreviewVars(footerContent.trim(), guildName);
  const previewAuthor = fillPreviewVars(authorName.trim(), guildName);
  const thumbRaw = thumbnailUrl.trim();
  // No sustituir {{icon_user}} por el del servidor si aún no hay avatar
  const resolveIconPreview = (raw: string, emptyFallback: string | null) => {
    const resolved = resolveMediaUrl(raw, iconMap);
    if (resolved) return resolved;
    if (/^\{\{icon_/i.test(raw.trim())) return null;
    return emptyFallback;
  };
  const previewThumb = asEmbed && showThumb ? resolveIconPreview(thumbRaw, guildIcon) : null;
  const previewImage =
    asEmbed && showImage
      ? resolveIconPreview(imageUrl, null)
      : null;
  const previewAuthorIcon = showAuthor
    ? resolveIconPreview(authorIconUrl.trim(), null)
    : null;
  const previewFooterIcon = showFooterIcon
    ? resolveIconPreview(footerIconUrl.trim(), null)
    : null;

  return (
    <div className="lp-stagger mx-auto max-w-[1124px] space-y-6">
      <PageHeader
        kicker="Mensajes"
        title="Embeds y textos"
        description="Textos y formato de avisos de moderación, del panel de verificación y de la bienvenida de tickets. Canales y comportamiento se configuran en cada módulo."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,600px)_minmax(400px,500px)] lg:justify-center">
        <Card
          title={field.label}
          description={SUBTITLES[field.key] || 'Personaliza este mensaje.'}
          actions={<VarsHelpButton messageKey={field.key} messageLabel={field.label} />}
        >
          <div className="space-y-3">
            <MessageTypeSelect value={field.key} onChange={setActive} fields={availableFields} />

            <Field label="Estilo">
              <MessageFormatTabs asEmbed={asEmbed} onAsEmbed={(v) => set(asEmbedKey, v)} />
            </Field>

          {!asEmbed ? (
              <Field label="Mensaje">
                <PlainMessageEditor
                  value={desc}
                  onChange={(v) => set(field.descKey, v)}
                  vars={textVarsFor(field.key)}
                  channels={channels}
                  roles={roles}
                  placeholder="Escribe el mensaje…"
                />
              </Field>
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
              vars={textVarsFor(field.key)}
              iconVars={iconVarsFor(field.key)}
              messageKey={field.key}
              messageLabel={field.label}
              channels={channels}
              roles={roles}
              showThumbnail={showThumb}
              onThumbnail={(v) => set(thumbnailKey, v)}
              thumbnailUrl={thumbnailUrl}
              onThumbnailUrl={(v) => set(thumbnailUrlKey, v)}
              showFooterText={showFooterText}
              onFooterText={(v) => set(footerTextKey, v)}
              footerTextValue={footerContent}
              onFooterTextValue={(v) => set(footerContentKey, v)}
              showFooterIcon={showFooterIcon}
              onFooterIcon={(v) => set(footerIconKey, v)}
              footerIconUrl={footerIconUrl}
              onFooterIconUrl={(v) => set(footerIconUrlKey, v)}
              showImage={showImage}
              onShowImage={(v) => set(imageKey, v)}
              imageUrl={imageUrl}
              onImageUrl={(v) => set(imageUrlKey, v)}
              showAuthor={showAuthor}
              onAuthor={(v) => set(authorKey, v)}
              authorName={authorName}
              onAuthorName={(v) => set(authorNameKey, v)}
              authorUrl={authorUrl}
              onAuthorUrl={(v) => set(authorUrlKey, v)}
              authorIconUrl={authorIconUrl}
              onAuthorIconUrl={(v) => set(authorIconUrlKey, v)}
              showTimestamp={showTimestamp}
              onTimestamp={(v) => set(timestampKey, v)}
              timestampValue={
                timestampValue || (showTimestamp && settings[timestampValueKey] == null ? '{{timestamp}}' : '')
              }
              onTimestampValue={(v) => set(timestampValueKey, v)}
              parts={{ thumbnail: true, footer: true, image: true, author: true }}
              hideColor={isWelcome}
              defaultTitle={defaults.title}
              defaultDescription={defaults.desc}
              defaultFooter={defaults.footer}
              defaultFooterIcon={defaultFooterIcon(field.key)}
              defaultThumbnail={defaultThumbnail(field.key)}
              defaultImage=""
              defaultAuthorIcon={defaultAuthorIcon}
              onResetField={(f) => {
                // Volver al valor de fábrica del bot: se borra el valor y también el interruptor
                // antiguo (on/off) que lo acompañaba, si no el campo volvería a derivar lo mismo.
                const keys = {
                  title: [field.titleKey || ''],
                  description: [field.descKey],
                  footer: [footerContentKey, footerTextKey],
                  footerIcon: [footerIconUrlKey, footerIconKey],
                  thumb: [thumbnailUrlKey, thumbnailKey],
                  image: [imageUrlKey, imageKey],
                  authorIcon: [authorIconUrlKey],
                }[f];
                for (const key of keys) if (key) set(key, null);
              }}
              guildIconUrl={guildIcon}
              icons={iconMap}
            />
          )}
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-lp-border bg-lp-sunken px-3.5 py-2.5 text-sm leading-relaxed text-lp-muted">
            <span
              className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-[var(--lp-border-strong)] text-[11px] leading-none"
              aria-hidden
            >
              i
            </span>
            <span>
              Los anuncios y las reglas reutilizables están en{' '}
              <Link href={`/dashboard/${guildId}/templates`} prefetch={false} className={inlineLinkClass}>
                Plantillas
              </Link>
              . El canal del panel y el rol que se entrega se configuran en{' '}
              <Link href={`/dashboard/${guildId}/verification`} prefetch={false} className={inlineLinkClass}>
                Verificación
              </Link>
              .
            </span>
          </div>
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
              showThumbnail={Boolean(previewThumb)}
              thumbnailUrl={previewThumb}
              footer={previewFooter}
              showFooterText={asEmbed && showFooterText}
              showFooterIcon={asEmbed && Boolean(previewFooterIcon)}
              footerIconUrl={previewFooterIcon}
              imageUrl={previewImage || undefined}
              buttonLabel={isVerification ? 'Verificarse' : isWelcome ? 'Reclamar' : undefined}
              showAuthor={asEmbed && showAuthor}
              authorName={previewAuthor}
              authorIconUrl={previewAuthorIcon}
              showTimestamp={asEmbed && showTimestamp}
            />
            </div>
          </div>
        </aside>
      </div>

      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save([...keys])} onReset={reset} />
    </div>
  );
}
