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
  /** Qué partes del embed aplica el bot (verificación solo usa thumbnail). */
  parts = { thumbnail: true, footer: true, image: true },
  appearanceHint = 'Color de la barra lateral del embed.',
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
  parts?: { thumbnail?: boolean; footer?: boolean; image?: boolean };
  appearanceHint?: string;
}) {
  const descRef = useRef<HTMLTextAreaElement>(null);
  const allowThumb = parts.thumbnail !== false;
  const allowFooter = parts.footer === true;
  const allowImage = parts.image === true;
  const showElements = allowThumb || allowFooter || allowImage;

  const showImageFields = allowImage && showImage;

  return (
    <div className="space-y-0">
      {showElements && (
        <FormSection title="Elementos" hint="Partes opcionales del embed.">
          <Field label="Elementos del embed" subtitle="¿Qué partes quieres mostrar en el mensaje?">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {allowThumb && (
                <PartToggle
                  label="Thumbnail"
                  hint="Icono del servidor a la derecha"
                  checked={showThumbnail}
                  onChange={onThumbnail}
                />
              )}
              {allowImage && (
                <PartToggle
                  label="Imagen"
                  hint="Imagen grande abajo"
                  checked={showImage}
                  onChange={onShowImage}
                />
              )}
              {allowFooter && (
                <>
                  <PartToggle
                    label="Texto del footer"
                    hint="Pie del mensaje"
                    checked={showFooterText}
                    onChange={onFooterText}
                  />
                  <PartToggle
                    label="Icono del footer"
                    hint="Icono junto al texto"
                    checked={showFooterIcon}
                    onChange={onFooterIcon}
                  />
                </>
              )}
            </div>
          </Field>
        </FormSection>
      )}

      <FormSection title="Contenido" hint="Texto del mensaje. Vacío = default del bot.">
        {!hideTitle && (
          <Field label="Título" subtitle="¿Qué título quieres mostrar? Vacío = default del bot.">
            <LimitedInput value={title} onChange={onTitle} placeholder="Dejar vacío para default" />
          </Field>
        )}
        <Field
          label={hideTitle ? 'Mensaje' : 'Descripción'}
          subtitle="¿Qué texto quieres mostrar? Vacío = default del bot."
        >
          <div className="relative rounded-xl border border-[var(--lp-border)] bg-[var(--lp-sunken)] focus-within:border-[var(--lp-border-strong)]">
            <textarea
              ref={descRef}
              className="min-h-[130px] w-full resize-y bg-transparent px-3.5 pt-3 pb-11 text-sm text-[#dbdee1] outline-none placeholder:text-[var(--lp-muted-soft)]"
              value={description}
              maxLength={LIMITS.description}
              onChange={(e) => onDescription(e.target.value.slice(0, LIMITS.description))}
              placeholder="Dejar vacío para default"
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

      <FormSection
        title={showImageFields ? 'Imagen y color' : 'Apariencia'}
        hint={showImageFields ? 'URL a la izquierda, color a la derecha. Vacío = imagen de ejemplo.' : appearanceHint}
      >
        <div className={`grid gap-4 ${showImageFields ? 'sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end' : ''}`}>
          {showImageFields && (
            <Field label="URL de la imagen" subtitle="¿Qué imagen grande quieres debajo del embed?">
              <ImageUrlInput
                value={imageUrl}
                onChange={(v) => onImageUrl(v.trim() ? v.trim() : null)}
              />
            </Field>
          )}
          <Field label="Color" subtitle="¿De qué color quieres la barra lateral?">
            <ColorPicker value={color} onChange={onColor} fallback={colorFallback} />
          </Field>
        </div>
      </FormSection>

      {allowFooter && showFooterText && (
        <FormSection title="Footer" hint="Vacío = texto por defecto del bot.">
          <LimitedInput
            value={footerTextValue}
            onChange={onFooterTextValue}
            max={2048}
            placeholder="Dejar vacío para default"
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
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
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
