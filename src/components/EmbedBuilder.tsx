'use client';

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

/** Alto de los textarea: crece con el texto entre ~6 y ~13 líneas y luego hace scroll interno. */
const TEXTAREA_MIN_PX = 132;
const TEXTAREA_MAX_PX = 300;

function useAutoGrow(ref: RefObject<HTMLTextAreaElement | null>, value: string) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    const next = Math.min(Math.max(el.scrollHeight, TEXTAREA_MIN_PX), TEXTAREA_MAX_PX);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > TEXTAREA_MAX_PX ? 'auto' : 'hidden';
  }, [ref, value]);
}
import { useT } from '@/components/I18nProvider';
import { ColorPicker, Field, ImageUrlInput, LIMITS } from '@/components/ui';
import { Icons } from '@/components/Icons';
import {
  MessageInsertToolbar,
  type InsertChannel as Channel,
  type InsertRole as Role,
  type InsertTarget,
} from '@/components/MessageInsertToolbar';
import { DATE_VARS, isValidTimestampValue, recommendedVarsFor, type IconUrlMap } from '@/lib/messageVars';

type FieldKey =
  | 'author'
  | 'authorUrl'
  | 'title'
  | 'description'
  | 'footer'
  | 'thumb'
  | 'image'
  | 'authorIcon'
  | 'footerIcon'
  | 'timestamp';
type SectionId = 'author' | 'body' | 'images' | 'footer';

/** Solo cabecera + contenido: sin tarjeta. */
function Section({
  title,
  open,
  onToggle,
  children,
  error = false,
}: {
  error?: boolean;
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <div className="border-b border-lp-border last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-2 py-2.5 text-left"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          className={`shrink-0 text-lp-muted transition ${open ? 'rotate-0' : '-rotate-90'}`}
          aria-hidden
        >
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-sm font-semibold text-white">{title}</span>
        {error && (
          <span className="flex items-center text-red-400" title={t('builder.reviewSection')}>
            <Icons.alert size={14} />
          </span>
        )}
      </button>
      {open ? <div className="space-y-2.5 pb-3">{children}</div> : null}
    </div>
  );
}

function InsertableText({
  error,
  fieldKey,
  value,
  onChange,
  max,
  placeholder,
  multiline = false,
  rows = 4,
  onActivate,
  toolbar,
  defaultText,
  onReset,
}: {
  /** Mensaje de error: borde rojo + texto debajo. */
  error?: string;
  /** Vuelve al valor por defecto del bot (guarda null). Solo se muestra si el valor difiere. */
  onReset?: () => void;
  /** Texto por defecto del bot (ya viene escrito en el campo); con `onReset` se puede volver a él. */
  defaultText?: string;
  fieldKey: FieldKey;
  value: string;
  onChange: (v: string) => void;
  max: number;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  onActivate: (key: FieldKey, el: HTMLTextAreaElement | HTMLInputElement) => void;
  toolbar?: ReactNode;
}) {
  const t = useT();
  const areaRef = useRef<HTMLTextAreaElement>(null);
  useAutoGrow(areaRef, multiline ? value : '');

  function remember(el: HTMLTextAreaElement | HTMLInputElement) {
    onActivate(fieldKey, el);
  }

  const counter = (
    <span className="flex items-center gap-1">
      <span className="pointer-events-none text-xs text-lp-muted">{`${value.length}/${max}`}</span>
      {onReset && defaultText !== undefined && value !== defaultText ? (
        <IconTipButton small label={t('builder.resetOriginalText')} onClick={onReset}>
          <Icons.reset size={14} />
        </IconTipButton>
      ) : null}
    </span>
  );

  return (
    <div
      className={`relative rounded-xl border bg-lp-sunken ${
        error ? 'border-red-500/70 focus-within:border-red-500' : 'border-lp-border focus-within:border-lp-border-strong'
      } ${
        multiline ? '' : 'h-11'
      }`}
    >
      {multiline ? (
        <textarea
          ref={areaRef}
          className="block w-full resize-y bg-transparent px-3 pt-2.5 pb-2 text-sm text-zinc-300 outline-none placeholder:text-lp-muted-soft"
          style={{ minHeight: TEXTAREA_MIN_PX, maxHeight: TEXTAREA_MAX_PX }}
          value={value}
          maxLength={max}
          onChange={(e) => {
            onChange(e.target.value.slice(0, max));
            remember(e.target);
          }}
          onFocus={(e) => remember(e.target)}
          onSelect={(e) => remember(e.currentTarget)}
          onKeyUp={(e) => remember(e.currentTarget)}
          onClick={(e) => remember(e.currentTarget)}
          placeholder={placeholder}
          rows={rows}
        />
      ) : (
        <input
          className={`h-11 w-full bg-transparent py-0 pl-3 ${defaultText ? 'pr-24' : 'pr-14'} text-sm text-zinc-300 outline-none placeholder:text-lp-muted-soft`}
          value={value}
          maxLength={max}
          onChange={(e) => {
            onChange(e.target.value.slice(0, max));
            remember(e.target);
          }}
          onFocus={(e) => remember(e.target)}
          onSelect={(e) => remember(e.currentTarget)}
          onKeyUp={(e) => remember(e.currentTarget)}
          onClick={(e) => remember(e.currentTarget)}
          placeholder={placeholder}
        />
      )}
      {toolbar && multiline ? (
        // Barra fija debajo del texto (no encima), así no tapa el contenido al hacer scroll.
        <div className="flex items-center justify-end gap-2 border-t border-lp-border/60 px-2 py-1.5">
          {counter}
          {toolbar}
        </div>
      ) : toolbar ? (
        <div className="absolute right-2 bottom-2 flex items-center gap-2">
          {counter}
          {toolbar}
        </div>
      ) : (
        <span
          className={`absolute ${multiline ? 'right-2 bottom-1.5' : 'top-1/2 right-2 -translate-y-1/2'}`}
        >
          {counter}
        </span>
      )}
    </div>
  );
}

/**
 * Secciones que aparecen/desaparecen (sin tarjetas).
 * Vacío = no se muestra. Iconos admiten {{icon_*}}.
 */
/** Botón de icono con tooltip al pasar el ratón. */
export function IconTipButton({
  label,
  onClick,
  children,
  small = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  small?: boolean;
}) {
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className={`${small ? 'rounded-md p-1' : 'rounded-lg p-1.5'} text-[var(--lp-muted)] transition hover:bg-white/[0.08] hover:text-white focus-visible:text-white`}
      >
        {children}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute top-full right-0 z-30 mt-1.5 w-max max-w-[240px] rounded-lg bg-[var(--lp-tooltip)] px-2.5 py-1.5 text-[12px] leading-snug text-zinc-200 opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity delay-0 group-hover:opacity-100 group-hover:delay-300 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}

export function EmbedForm({
  color,
  colorFallback,
  onColor,
  title,
  onTitle,
  hideTitle,
  description,
  onDescription,
  vars,
  channels,
  roles,
  onThumbnail,
  thumbnailUrl = '',
  onThumbnailUrl,
  onFooterText,
  footerTextValue,
  onFooterTextValue,
  showFooterIcon,
  onFooterIcon,
  footerIconUrl = '',
  onFooterIconUrl,
  onShowImage,
  imageUrl,
  onImageUrl,
  onAuthor,
  authorName,
  onAuthorName,
  authorUrl = '',
  onAuthorUrl,
  authorIconUrl = '',
  onAuthorIconUrl,
  onTimestamp,
  timestampValue = '',
  onTimestampValue,
  parts = { thumbnail: true, footer: true, image: true, author: true },
  hideColor = false,
  defaultTitle = '',
  defaultDescription = '',
  defaultFooter = '',
  defaultFooterIcon = '',
  defaultThumbnail,
  defaultImage,
  defaultAuthorIcon,
  onResetField,
  guildIconUrl = null,
  icons = null,
  iconVars = '{{icon_server}}',
  messageKey,
  messageLabel,
  showThumbnail: _st,
  showFooterText: _sft,
  showImage: _si,
  showAuthor: _sa,
  appearanceHint: _ah,
}: {
  color: string;
  colorFallback: string;
  onColor: (v: string) => void;
  title: string;
  onTitle: (v: string) => void;
  hideTitle?: boolean;
  description: string;
  onDescription: (v: string) => void;
  vars: string;
  channels: Channel[];
  roles: Role[];
  showThumbnail?: boolean;
  onThumbnail: (v: boolean) => void;
  thumbnailUrl?: string;
  onThumbnailUrl?: (v: string | null) => void;
  showFooterText?: boolean;
  onFooterText: (v: boolean) => void;
  footerTextValue: string;
  onFooterTextValue: (v: string) => void;
  showFooterIcon?: boolean;
  onFooterIcon?: (v: boolean) => void;
  footerIconUrl?: string;
  onFooterIconUrl?: (v: string | null) => void;
  showImage?: boolean;
  onShowImage: (v: boolean) => void;
  imageUrl: string;
  onImageUrl: (v: string | null) => void;
  showAuthor?: boolean;
  onAuthor: (v: boolean) => void;
  authorName: string;
  onAuthorName: (v: string) => void;
  authorUrl?: string;
  onAuthorUrl?: (v: string | null) => void;
  authorIconUrl?: string;
  onAuthorIconUrl?: (v: string | null) => void;
  showTimestamp?: boolean;
  onTimestamp?: (v: boolean) => void;
  timestampValue?: string;
  onTimestampValue?: (v: string | null) => void;
  parts?: { thumbnail?: boolean; footer?: boolean; image?: boolean; author?: boolean; timestamp?: boolean };
  appearanceHint?: string;
  hideColor?: boolean;
  defaultTitle?: string;
  defaultDescription?: string;
  defaultFooter?: string;
  /** Icono del footer por defecto del bot, como variable (p. ej. {{icon_moderator}}). */
  defaultFooterIcon?: string;
  defaultThumbnail?: string;
  defaultImage?: string;
  defaultAuthorIcon?: string;
  /** Vuelve un campo a su valor por defecto del bot (null en ajustes). */
  onResetField?: (field: 'title' | 'description' | 'footer' | 'footerIcon' | 'thumb' | 'image' | 'authorIcon') => void;
  guildIconUrl?: string | null;
  /** Avatares de ejemplo para {{icon_server}} / {{icon_user}} / {{icon_moderator}}. */
  icons?: IconUrlMap | null;
  /** `{{icon_*}}` que el bot rellena en este mensaje (campos de imagen/icono). */
  iconVars?: string;
  /** Tipo de mensaje (clave de EMBED_EDITOR_FIELDS) para las variables recomendadas. */
  messageKey?: string;
  messageLabel?: string;
}) {
  void _st;
  void _sft;
  void _si;
  void _sa;
  void _ah;

  const t = useT();
  const fieldLabels: Record<FieldKey, string> = {
    author: t('builder.fields.author'),
    authorUrl: t('builder.fields.authorUrl'),
    title: t('builder.fields.title'),
    description: t('builder.fields.description'),
    footer: t('builder.fields.footer'),
    thumb: t('builder.fields.thumb'),
    image: t('builder.fields.image'),
    authorIcon: t('builder.fields.authorIcon'),
    footerIcon: t('builder.fields.footerIcon'),
    timestamp: t('builder.fields.timestamp'),
  };

  const iconMap = icons || {
    icon_server: guildIconUrl,
    icon_user: guildIconUrl,
    icon_moderator: guildIconUrl,
  };

  const allowThumb = parts.thumbnail !== false && Boolean(onThumbnailUrl);
  const allowFooter = parts.footer !== false;
  const allowImage = parts.image !== false;
  const allowAuthor = parts.author !== false;
  const showImages = allowImage || allowThumb;

  const [open, setOpen] = useState<Record<SectionId, boolean>>({
    author: true,
    body: true,
    images: false,
    footer: false,
  });

  const [activeField, setActiveField] = useState<FieldKey>('description');
  const targetRef = useRef<InsertTarget>({
    value: '',
    onChange: () => {},
    max: LIMITS.description,
    el: null,
    start: 0,
    end: 0,
  });

  const activate = useCallback((key: FieldKey, el: HTMLTextAreaElement | HTMLInputElement) => {
    setActiveField(key);
    targetRef.current.el = el;
    targetRef.current.start = el.selectionStart ?? el.value.length;
    targetRef.current.end = el.selectionEnd ?? el.value.length;
  }, []);

  const resolveTarget = useCallback((): InsertTarget => {
    const map: Record<FieldKey, { value: string; onChange: (v: string) => void; max: number }> = {
      author: {
        value: authorName,
        onChange: (v) => {
          onAuthorName(v);
          onAuthor(Boolean(v.trim()));
        },
        max: 256,
      },
      authorUrl: {
        value: authorUrl,
        onChange: (v) => onAuthorUrl?.(v.trim() || null),
        max: 500,
      },
      authorIcon: {
        value: authorIconUrl,
        onChange: (v) => onAuthorIconUrl?.(v.trim()),
        max: 500,
      },
      title: { value: title, onChange: onTitle, max: LIMITS.title },
      description: { value: description, onChange: onDescription, max: LIMITS.description },
      footer: {
        value: footerTextValue,
        onChange: (v) => {
          onFooterTextValue(v);
          onFooterText(true);
        },
        max: 2048,
      },
      footerIcon: {
        value: footerIconUrl,
        onChange: (v) => {
          const t = v.trim();
          onFooterIconUrl?.(t);
          onFooterIcon?.(Boolean(t) || showFooterIcon !== false);
        },
        max: 500,
      },
      timestamp: {
        value: timestampValue,
        onChange: (v) => {
          const t = v.trim();
          onTimestampValue?.(t || null);
          onTimestamp?.(Boolean(t));
        },
        max: 64,
      },
      thumb: {
        value: thumbnailUrl,
        onChange: (v) => {
          const t = v.trim();
          onThumbnailUrl?.(t);
          onThumbnail(Boolean(t));
        },
        max: 500,
      },
      image: {
        value: imageUrl,
        onChange: (v) => {
          const t = v.trim();
          onImageUrl(t);
          onShowImage(Boolean(t));
        },
        max: 500,
      },
    };
    const field = map[activeField] || map.description;
    targetRef.current.value = field.value;
    targetRef.current.onChange = (next) => {
      field.onChange(next);
      targetRef.current.value = next;
    };
    targetRef.current.max = field.max;
    return targetRef.current;
  }, [
    activeField,
    authorName,
    onAuthorName,
    onAuthor,
    authorUrl,
    onAuthorUrl,
    authorIconUrl,
    onAuthorIconUrl,
    title,
    onTitle,
    description,
    onDescription,
    footerTextValue,
    onFooterTextValue,
    onFooterText,
    footerIconUrl,
    onFooterIconUrl,
    onFooterIcon,
    showFooterIcon,
    timestampValue,
    onTimestampValue,
    onTimestamp,
    thumbnailUrl,
    onThumbnailUrl,
    onThumbnail,
    imageUrl,
    onImageUrl,
    onShowImage,
  ]);

  function toggle(id: SectionId) {
    setOpen((o) => ({ ...o, [id]: !o[id] }));
  }

  // Texto → variables de texto; imagen/iconos → {{icon_*}}; Fecha → {{timestamp}}; URL del autor → ninguna.
  const fieldVars =
    activeField === 'thumb' || activeField === 'image' || activeField === 'authorIcon' || activeField === 'footerIcon'
      ? iconVars
      : activeField === 'timestamp'
        ? DATE_VARS
        : activeField === 'authorUrl'
          ? ''
          : vars;

  const fieldKind: 'text' | 'icons' | 'date' | 'none' =
    activeField === 'thumb' || activeField === 'image' || activeField === 'authorIcon' || activeField === 'footerIcon'
      ? 'icons'
      : activeField === 'timestamp'
        ? 'date'
        : activeField === 'authorUrl'
          ? 'none'
          : 'text';
  const recVars = messageKey && fieldKind !== 'none' ? recommendedVarsFor(messageKey, fieldKind) : '';
  const contextLabel = [messageLabel, fieldLabels[activeField]].filter(Boolean).join(' · ');

  const insertBar = (
    <MessageInsertToolbar
      resolveTarget={resolveTarget}
      vars={fieldVars}
      recommendedVars={recVars}
      contextLabel={contextLabel}
      channels={channels}
      roles={roles}
      menuPlacement="up"
    />
  );


  // Como message.style: icono sin nombre = error en el nombre (el bot no envía el autor)
  const authorError =
    authorIconUrl.trim() && !authorName.trim() ? t('builder.errors.authorNameRequired') : undefined;

  return (
    <div className="space-y-0">
      {allowAuthor && (
        <Section
          title={t('builder.sections.author')}
          open={open.author}
          onToggle={() => toggle('author')}
          error={Boolean(authorError)}
        >
          <Field label={t('builder.fields.author')}>
            <InsertableText
              fieldKey="author"
              value={authorName}
              onChange={(v) => {
                onAuthorName(v);
                onAuthor(Boolean(v.trim()));
              }}
              max={256}
              placeholder={t('builder.placeholders.authorName')}
              onActivate={activate}
              error={authorError}
            />
            {authorError && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-red-400" role="alert">
                <Icons.alert size={13} className="shrink-0" />
                {authorError}
              </p>
            )}
          </Field>
          {(onAuthorUrl || onAuthorIconUrl) && (
            <div
              className={`grid items-end gap-2.5 ${onAuthorUrl && onAuthorIconUrl ? 'sm:grid-cols-2' : ''}`}
            >
              {onAuthorUrl && (
                <Field label={t('builder.fields.authorUrl')}>
                  <InsertableText
                    fieldKey="authorUrl"
                    value={authorUrl}
                    onChange={(v) => onAuthorUrl(v.trim() || null)}
                    max={500}
                    placeholder={t('builder.placeholders.authorUrl')}
                    onActivate={activate}
                  />
                </Field>
              )}
              {onAuthorIconUrl && (
                <Field
                  label={t('builder.fields.authorIcon')}
                >
                  <ImageUrlInput
                    value={authorIconUrl}
                    onChange={(v) => onAuthorIconUrl(v.trim())}
                    icons={iconMap}
                    fallbackSrc=""
                    defaultValue={defaultAuthorIcon}
                    onReset={onResetField ? () => onResetField('authorIcon') : undefined}
                    onFocusField={(el) => activate('authorIcon', el)}
                  />
                </Field>
              )}
            </div>
          )}
        </Section>
      )}

      <Section title={t('builder.sections.body')} open={open.body} onToggle={() => toggle('body')}>
        {!hideTitle && (
          <Field label={t('builder.fields.title')}>
            <InsertableText
              fieldKey="title"
              value={title}
              onChange={onTitle}
              max={LIMITS.title}
              placeholder={t('builder.placeholders.title')}
              defaultText={defaultTitle}
              onReset={onResetField ? () => onResetField('title') : undefined}
              onActivate={activate}
            />
          </Field>
        )}
        <Field label={hideTitle ? t('builder.fields.message') : t('builder.fields.description')}>
          <InsertableText
            fieldKey="description"
            value={description}
            onChange={onDescription}
            max={LIMITS.description}
            placeholder={t('builder.placeholders.message')}
            defaultText={defaultDescription}
            onReset={onResetField ? () => onResetField('description') : undefined}
            onActivate={activate}
            multiline
            toolbar={insertBar}
          />
        </Field>
        {!hideColor && (
          <Field label={t('builder.fields.color')}>
            <ColorPicker value={color} onChange={onColor} fallback={colorFallback} />
          </Field>
        )}
      </Section>

      {showImages && (
        <Section title={t('builder.sections.images')} open={open.images} onToggle={() => toggle('images')}>
          <div className={`grid items-end gap-2.5 ${allowImage && allowThumb ? 'sm:grid-cols-2' : ''}`}>
            {allowImage && (
              <Field label={t('builder.fields.image')}>
                <ImageUrlInput
                  value={imageUrl}
                  onChange={(v) => {
                    const next = v.trim();
                    onImageUrl(next);
                    onShowImage(Boolean(next));
                  }}
                  icons={iconMap}
                  fallbackSrc=""
                  defaultValue={defaultImage}
                  onReset={onResetField ? () => onResetField('image') : undefined}
                  onFocusField={(el) => activate('image', el)}
                />
              </Field>
            )}
            {allowThumb && (
              <Field label={t('builder.fields.thumb')}>
                <ImageUrlInput
                  value={thumbnailUrl}
                  onChange={(v) => {
                    const next = v.trim();
                    onThumbnailUrl?.(next);
                    onThumbnail(Boolean(next));
                  }}
                  icons={iconMap}
                  fallbackSrc=""
                  defaultValue={defaultThumbnail}
                  onReset={onResetField ? () => onResetField('thumb') : undefined}
                  onFocusField={(el) => activate('thumb', el)}
                />
              </Field>
            )}
          </div>
        </Section>
      )}

      {allowFooter && (
        <Section title={t('builder.sections.footer')} open={open.footer} onToggle={() => toggle('footer')}>
          <Field label={t('builder.fields.footerText')}>
            <InsertableText
              fieldKey="footer"
              value={footerTextValue}
              onChange={(v) => {
                onFooterTextValue(v);
                onFooterText(true);
              }}
              max={2048}
              placeholder={t('builder.placeholders.footer')}
              defaultText={defaultFooter}
              onReset={onResetField ? () => onResetField('footer') : undefined}
              onActivate={activate}
            />
          </Field>
          {(onFooterIconUrl || onTimestampValue) && (
            <div
              className={`grid items-end gap-2.5 ${onFooterIconUrl && onTimestampValue ? 'sm:grid-cols-2' : ''}`}
            >
              {onFooterIconUrl && (
                <Field
                  label={t('builder.fields.footerIcon')}
                  hint={
                    footerIconUrl.trim() && !footerTextValue.trim()
                      ? t('builder.errors.footerIconNeedsText')
                      : undefined
                  }
                >
                  <ImageUrlInput
                    value={footerIconUrl}
                    onChange={(v) => {
                      const t = v.trim();
                      onFooterIconUrl(t);
                      // Vacío = icono por defecto del bot (no lo apaga)
                      onFooterIcon?.(true);
                    }}
                    icons={iconMap}
                    fallbackSrc=""
                    defaultValue={defaultFooterIcon}
                    onReset={onResetField ? () => onResetField('footerIcon') : undefined}
                    onFocusField={(el) => activate('footerIcon', el)}
                  />
                </Field>
              )}
              {onTimestampValue && (
                <Field label={t('builder.fields.timestamp')}>
                  <InsertableText
                    fieldKey="timestamp"
                    value={timestampValue}
                    onChange={(v) => {
                      const next = v.trim();
                      onTimestampValue(next || null);
                      onTimestamp?.(Boolean(next));
                    }}
                    max={64}
                    placeholder={t('builder.placeholders.timestamp')}
                    onActivate={activate}
                  />
                  {!isValidTimestampValue(timestampValue) && (
                    <p className="mt-1 text-[11px] text-amber-400">{t('builder.errors.timestampInvalid')}</p>
                  )}
                </Field>
              )}
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

export function PlainMessageEditor({
  value,
  onChange,
  vars,
  channels,
  roles,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  vars: string;
  channels: Channel[];
  roles: Role[];
  placeholder?: string;
}) {
  const t = useT();
  const ph = placeholder ?? t('builder.placeholders.message');
  const ref = useRef<HTMLTextAreaElement>(null);
  useAutoGrow(ref, value);
  return (
    <div className="relative rounded-xl border border-lp-border bg-lp-sunken focus-within:border-lp-border-strong">
      <textarea
        ref={ref}
        className="block w-full resize-y bg-transparent px-3.5 pt-3 pb-2 text-sm text-zinc-300 outline-none placeholder:text-lp-muted-soft"
        style={{ minHeight: TEXTAREA_MIN_PX, maxHeight: TEXTAREA_MAX_PX }}
        value={value}
        maxLength={LIMITS.description}
        onChange={(e) => onChange(e.target.value.slice(0, LIMITS.description))}
        placeholder={ph}
        rows={4}
      />
      <div className="flex justify-end border-t border-lp-border/60 px-2 py-1.5">
        <MessageInsertToolbar
          value={value}
          onChange={onChange}
          max={LIMITS.description}
          inputRef={ref}
          vars={vars}
          channels={channels}
          roles={roles}
        />
      </div>
    </div>
  );
}
