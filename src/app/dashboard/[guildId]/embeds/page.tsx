'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useGuildSettings } from '@/hooks/useGuildSettings';
import {
  Card,
  Field,
  SaveBar,
  LimitedInput,
  LimitedTextarea,
  PageHeader,
  VariableChips,
  ColorPicker,
  MessageFormatRow,
  inputClass,
  LIMITS,
} from '@/components/ui';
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
      subtitle="Público = canal del servidor · DM = mensaje privado."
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
  const [active, setActive] = useState<EmbedKey>(EMBED_EDITOR_FIELDS[0].key);
  const [previewImageUrl, setPreviewImageUrl] = useState('');
  const previewRef = useRef<HTMLDivElement>(null);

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

  const stylePrefixForScroll = (availableFields.find((f) => f.key === active) || availableFields[0])?.stylePrefix;
  const formatSig = stylePrefixForScroll
    ? [
        settings[`${stylePrefixForScroll}_as_embed`],
        settings[`${stylePrefixForScroll}_thumbnail`],
        settings[`${stylePrefixForScroll}_footer_text`],
        settings[`${stylePrefixForScroll}_footer_icon`],
        settings[`${stylePrefixForScroll}_image`],
      ].join('|')
    : '';
  const skipScroll = useRef(true);
  useEffect(() => {
    if (skipScroll.current) {
      skipScroll.current = false;
      return;
    }
    const scroller = previewRef.current?.closest('main');
    if (!scroller) return;
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' });
  }, [formatSig]);

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const field = availableFields.find((f) => f.key === active) || availableFields[0];
  const noTitle = 'noTitle' in field && Boolean(field.noTitle);
  const stylePrefix = field.stylePrefix;
  const asEmbedKey = `${stylePrefix}_as_embed`;
  const thumbnailKey = `${stylePrefix}_thumbnail`;
  const footerTextKey = `${stylePrefix}_footer_text`;
  const footerIconKey = `${stylePrefix}_footer_icon`;
  const imageKey = `${stylePrefix}_image`;
  const asEmbed = settings[asEmbedKey] !== false;
  const showThumb = settings[thumbnailKey] !== false;
  const showFooterText = settings[footerTextKey] !== false;
  const showFooterIcon = settings[footerIconKey] !== false;
  const showImage = settings[imageKey] === true;
  const title = field.titleKey ? String(settings[field.titleKey] || '') : '';
  const desc = String(settings[field.descKey] || '');
  const color = normalizeHex(
    String(settings[field.colorKey] || ''),
    EMBED_COLOR_DEFAULTS[field.colorKey] || '#ff6b00'
  );
  const previewTitle = noTitle ? '' : title || `(default) ${field.label}`;
  const previewDesc = desc || 'Texto por defecto del bot / i18n';
  const isDm = field.key.includes('_dm') || field.key === 'auto_ban';
  const kind = previewKind(field.key);
  const fields = isDm || field.key === 'auto_ban_public' ? undefined : moderationPreviewFields(kind);
  const keys = availableFields.flatMap((f) =>
    [
      f.titleKey,
      f.descKey,
      f.colorKey,
      `${f.stylePrefix}_as_embed`,
      `${f.stylePrefix}_thumbnail`,
      `${f.stylePrefix}_footer_text`,
      `${f.stylePrefix}_footer_icon`,
      `${f.stylePrefix}_image`,
    ].filter(Boolean)
  );

  function insertVar(token: string) {
    const next = `${desc}${desc && !desc.endsWith(' ') ? ' ' : ''}${token}`.slice(0, LIMITS.description);
    set(field.descKey, next);
  }

  return (
    <div className="lp-embed-page mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Embeds y textos"
        description="Título, descripción, color y formato. El comportamiento (público/DM/auto-ban) se configura en Moderación y Advertencias."
      />

      <p className="text-sm text-zinc-200">
        Anuncios y reglas en{' '}
        <Link href={`/dashboard/${guildId}/templates`} prefetch={false} className="lp-link">
          Plantillas
        </Link>
        .
      </p>

      <Card title={field.label} description={SUBTITLES[field.key] || 'Personaliza este mensaje.'}>
        <MessageTypeSelect value={field.key} onChange={setActive} fields={availableFields} />

        {!noTitle && (
          <Field
            label="Título"
            subtitle="Aparece arriba del mensaje. Vacío = título por defecto del bot."
          >
            <LimitedInput
              value={title}
              onChange={(v) => set(field.titleKey, v)}
              placeholder="Dejar vacío para default"
            />
          </Field>
        )}

        <Field
          label={noTitle ? 'Mensaje' : 'Descripción'}
          subtitle={
            noTitle
              ? 'Solo descripción (sin título). Admite markdown y variables.'
              : 'Cuerpo del mensaje. Puedes usar markdown básico (**negrita**, `código`) y variables.'
          }
        >
          <LimitedTextarea
            value={desc}
            onChange={(v) => set(field.descKey, v)}
            placeholder="Dejar vacío para default"
          />
        </Field>

        <VariableChips vars={field.vars} onInsert={insertVar} />

        <Field label="Formato" subtitle="Embed o texto, color y qué partes se muestran.">
          <div className="space-y-2">
            <MessageFormatRow
              asEmbed={asEmbed}
              onAsEmbed={(v) => set(asEmbedKey, v)}
              thumbnail={showThumb}
              onThumbnail={(v) => set(thumbnailKey, v)}
              footerText={showFooterText}
              onFooterText={(v) => set(footerTextKey, v)}
              footerIcon={showFooterIcon}
              onFooterIcon={(v) => set(footerIconKey, v)}
              image={showImage}
              onImage={(v) => set(imageKey, v)}
            />
            {asEmbed && (
              <div className={`grid gap-2 ${showImage ? 'sm:grid-cols-2' : ''}`}>
                <ColorPicker
                  value={color}
                  fallback={EMBED_COLOR_DEFAULTS[field.colorKey]}
                  onChange={(v) => set(field.colorKey, normalizeHex(v, EMBED_COLOR_DEFAULTS[field.colorKey]))}
                />
                {showImage && (
                  <input
                    type="url"
                    className={inputClass}
                    value={previewImageUrl}
                    onChange={(e) => setPreviewImageUrl(e.target.value)}
                    placeholder="Link de imagen (vacío = ejemplo)"
                    spellCheck={false}
                  />
                )}
              </div>
            )}
          </div>
        </Field>

        <Field label="Vista previa" subtitle="Así se verá aproximadamente en Discord.">
          <div ref={previewRef} className="scroll-mb-24">
          <DiscordMessagePreview
            title={previewTitle}
            description={previewDesc}
            color={color}
            fields={fields}
            asEmbed={asEmbed}
            showThumbnail={asEmbed && showThumb}
            footer={!asEmbed || isDm || noTitle ? undefined : 'Moderador: Moderador#0001'}
            showFooterText={showFooterText}
            showFooterIcon={showFooterIcon}
            imageUrl={asEmbed && showImage ? safeImageUrl(previewImageUrl) : undefined}
          />
          </div>
        </Field>
      </Card>

      <SaveBar dirty={dirty} saving={saving} message={message} onClearMessage={clearMessage} onSave={() => save([...keys])} onReset={reset} />
    </div>
  );
}
