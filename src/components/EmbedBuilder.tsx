'use client';

import { useRef, type ReactNode } from 'react';
import { ColorPicker, Field, ImageUrlInput, LimitedInput, LIMITS, SectionRule } from '@/components/ui';
import {
  MessageInsertToolbar,
  type InsertChannel as Channel,
  type InsertRole as Role,
} from '@/components/MessageInsertToolbar';

function FormSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 pt-6">
      <div>
        <h3 className="text-[15px] font-semibold text-white">{title}</h3>
        {hint && <p className="mt-1 text-sm leading-relaxed text-[var(--lp-muted)]">{hint}</p>}
        <SectionRule className="mt-3" />
      </div>
      {children}
    </section>
  );
}

/** Formulario de embed (sin imitar Discord: eso va en la vista previa). */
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
  showThumbnail,
  onThumbnail,
  showFooterText,
  onFooterText,
  footerTextValue,
  onFooterTextValue,
  showFooterIcon,
  onFooterIcon,
  showImage,
  onShowImage,
  imageUrl,
  onImageUrl,
  showAuthor,
  onAuthor,
  authorName,
  onAuthorName,
  showTimestamp,
  onTimestamp,
  /** Qué partes del embed aplica el bot (verificación solo usa thumbnail). */
  parts = { thumbnail: true, footer: true, image: true, author: true, timestamp: true },
  appearanceHint = 'Color de la barra lateral del embed.',
  hideColor = false,
  defaultTitle = '',
  defaultDescription = '',
  defaultFooter = '',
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
  showThumbnail: boolean;
  onThumbnail: (v: boolean) => void;
  showFooterText: boolean;
  onFooterText: (v: boolean) => void;
  footerTextValue: string;
  onFooterTextValue: (v: string) => void;
  showFooterIcon: boolean;
  onFooterIcon: (v: boolean) => void;
  showImage: boolean;
  onShowImage: (v: boolean) => void;
  imageUrl: string;
  onImageUrl: (v: string | null) => void;
  showAuthor: boolean;
  onAuthor: (v: boolean) => void;
  authorName: string;
  onAuthorName: (v: string) => void;
  showTimestamp: boolean;
  onTimestamp: (v: boolean) => void;
  parts?: { thumbnail?: boolean; footer?: boolean; image?: boolean; author?: boolean; timestamp?: boolean };
  appearanceHint?: string;
  /** El color lo define otra pantalla (p. ej. el panel de tickets). */
  hideColor?: boolean;
  /** Texto que usa el bot si el campo queda vacío. */
  defaultTitle?: string;
  defaultDescription?: string;
  defaultFooter?: string;
}) {
  const descRef = useRef<HTMLTextAreaElement>(null);
  const canUseDefault = !title && !description && Boolean(defaultTitle || defaultDescription);
  const allowThumb = parts.thumbnail !== false;
  const allowFooter = parts.footer !== false;
  const allowImage = parts.image === true;
  const allowAuthor = parts.author !== false;
  const allowTimestamp = parts.timestamp !== false;
  const showElements = allowThumb || allowFooter || allowImage || allowAuthor || allowTimestamp;

  const showImageFields = allowImage && showImage;

  return (
    <div className="space-y-0">
      {showElements && (
        <FormSection title="Elementos" hint="Partes opcionales del embed.">
          <Field label="Elementos del embed" subtitle="¿Qué partes quieres mostrar? El orden es el del mensaje.">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_11rem]">
              {allowAuthor && (
                <PartToggle
                  label="Autor"
                  hint="Arriba, a la izquierda del título"
                  checked={showAuthor}
                  onChange={onAuthor}
                />
              )}
              {allowThumb && (
                <PartToggle
                  label="Thumbnail"
                  hint="A la derecha del título"
                  checked={showThumbnail}
                  onChange={onThumbnail}
                />
              )}
              {allowImage && (
                <PartToggle
                  wide
                  label="Imagen"
                  hint="Grande, debajo del texto"
                  checked={showImage}
                  onChange={onShowImage}
                />
              )}
              {allowFooter && (
                <>
                  <PartToggle
                    label="Icono del footer"
                    hint="A la izquierda del pie"
                    checked={showFooterIcon}
                    onChange={onFooterIcon}
                  />
                  <PartToggle
                    label="Texto del footer"
                    hint="A la derecha del icono"
                    checked={showFooterText}
                    onChange={onFooterText}
                  />
                </>
              )}
              {allowTimestamp && (
                <PartToggle
                  wide
                  label="Fecha"
                  hint="Hora de envío, al final del pie"
                  checked={showTimestamp}
                  onChange={onTimestamp}
                />
              )}
            </div>
          </Field>
        </FormSection>
      )}

      {allowAuthor && showAuthor && (
        <FormSection title="Autor" hint="Vacío = nombre del servidor. El icono es el del servidor.">
          <LimitedInput
            value={authorName}
            onChange={onAuthorName}
            max={256}
            placeholder="Nombre del servidor"
          />
        </FormSection>
      )}

      <FormSection title="Contenido" hint="Texto del mensaje. Vacío = el texto que ves de ejemplo.">
        {canUseDefault && (
          <button
            type="button"
            onClick={() => {
              if (!hideTitle && defaultTitle) onTitle(defaultTitle);
              if (defaultDescription) onDescription(defaultDescription.slice(0, LIMITS.description));
            }}
            className="lp-btn-ghost lp-btn-sm"
          >
            Partir del texto actual
          </button>
        )}
        {!hideTitle && (
          <Field label="Título" subtitle="¿Qué título quieres mostrar? Vacío = el del bot.">
            <LimitedInput value={title} onChange={onTitle} placeholder={defaultTitle || 'Dejar vacío para default'} />
          </Field>
        )}
        <Field
          label={hideTitle ? 'Mensaje' : 'Descripción'}
          subtitle="¿Qué texto quieres mostrar? Vacío = el del bot."
        >
          <div className="relative rounded-xl border border-[var(--lp-border)] bg-[var(--lp-sunken)] focus-within:border-[var(--lp-border-strong)]">
            <textarea
              ref={descRef}
              className="min-h-[130px] w-full resize-y bg-transparent px-3.5 pt-3 pb-11 text-sm text-[#dbdee1] outline-none placeholder:text-[var(--lp-muted-soft)]"
              value={description}
              maxLength={LIMITS.description}
              onChange={(e) => onDescription(e.target.value.slice(0, LIMITS.description))}
              placeholder={defaultDescription || 'Dejar vacío para default'}
              rows={5}
            />
            <div className="absolute right-2 bottom-2 flex items-center gap-2">
              <span className="text-[10px] text-[var(--lp-muted)]">
                {description.length}/{LIMITS.description}
              </span>
              <MessageInsertToolbar
                value={description}
                onChange={onDescription}
                max={LIMITS.description}
                inputRef={descRef}
                vars={vars}
                channels={channels}
                roles={roles}
              />
            </div>
          </div>
        </Field>
      </FormSection>

      {(!hideColor || showImageFields) && (
        <FormSection
          title={showImageFields ? (hideColor ? 'Imagen' : 'Imagen y color') : 'Apariencia'}
          hint={
            showImageFields
              ? hideColor
                ? 'Vacío = imagen de ejemplo.'
                : 'URL a la izquierda, color a la derecha. Vacío = imagen de ejemplo.'
              : appearanceHint
          }
        >
          <div
            className={`grid gap-4 ${showImageFields && !hideColor ? 'sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end' : ''}`}
          >
            {showImageFields && (
              <Field label="URL de la imagen" subtitle="¿Qué imagen grande quieres debajo del embed?">
                <ImageUrlInput
                  value={imageUrl}
                  onChange={(v) => onImageUrl(v.trim() ? v.trim() : null)}
                />
              </Field>
            )}
            {!hideColor && (
              <Field label="Color" subtitle="¿De qué color quieres la barra lateral?">
                <ColorPicker value={color} onChange={onColor} fallback={colorFallback} />
              </Field>
            )}
          </div>
        </FormSection>
      )}

      {allowFooter && showFooterText && (
        <FormSection title="Footer" hint="Vacío = texto por defecto del bot.">
          <LimitedInput
            value={footerTextValue}
            onChange={onFooterTextValue}
            max={2048}
            placeholder={defaultFooter || 'Vacío = el texto del bot'}
          />
        </FormSection>
      )}
    </div>
  );
}

function PartToggle({
  label,
  hint,
  checked,
  onChange,
  wide = false,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition ${wide ? 'sm:col-span-2' : ''} ${
        checked
          ? 'border-[var(--lp-border-strong)] bg-lp-raised text-white'
          : 'border-[var(--lp-border)] bg-lp-surface text-[var(--lp-muted)] hover:border-[var(--lp-border-strong)]'
      }`}
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium text-white">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-[var(--lp-muted)]">{hint}</span>}
      </span>
      <span className={`relative h-5 w-8 shrink-0 rounded-full transition ${checked ? 'bg-[var(--lp-accent)]' : 'bg-[var(--lp-muted-soft)]'}`}>
        <span
          className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition ${checked ? 'translate-x-3' : ''}`}
        />
      </span>
    </button>
  );
}

export function PlainMessageEditor({
  value,
  onChange,
  vars,
  channels,
  roles,
  placeholder = 'Escribe el mensaje…',
}: {
  value: string;
  onChange: (v: string) => void;
  vars: string;
  channels: Channel[];
  roles: Role[];
  placeholder?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="relative rounded-xl border border-[var(--lp-border)] bg-[var(--lp-sunken)] focus-within:border-[var(--lp-border-strong)]">
      <textarea
        ref={ref}
        className="min-h-28 w-full resize-y bg-transparent px-3.5 pt-3 pb-11 text-sm text-[#dbdee1] outline-none placeholder:text-[var(--lp-muted-soft)]"
        value={value}
        maxLength={LIMITS.description}
        onChange={(e) => onChange(e.target.value.slice(0, LIMITS.description))}
        placeholder={placeholder}
        rows={4}
      />
      <div className="absolute right-2 bottom-2">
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
