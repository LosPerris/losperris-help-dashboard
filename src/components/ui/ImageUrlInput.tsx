'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/components/I18nProvider';
import { inputClass } from './inputs';
import { Icons } from '@/components/Icons';
import { ICON_VAR_KEYS, isHttpUrl, resolveMediaUrl, type IconUrlMap } from '@/lib/messageVars';

function isIconVar(raw: string) {
  const m = /^\{\{(icon_\w+)\}\}$/i.exec(raw.trim());
  return Boolean(m && ICON_VAR_KEYS.includes(m[1].toLowerCase()));
}

function resolvePreviewSrc(raw: string, fallback: string, icons?: IconUrlMap | null) {
  const t = raw.trim();
  if (!t) return fallback;
  if (isIconVar(t)) {
    // Solo la URL de esa variable — no sustituir icon_user por el del servidor
    return resolveMediaUrl(t, icons || {}) || '';
  }
  if (isHttpUrl(t)) return t;
  return fallback;
}

/** Misma fila que ColorPicker: cuadrado + input. */
export function ImageUrlInput({
  value,
  onChange,
  fallbackSrc = '/back.png',
  placeholder,
  icons = null,
  onFocusField,
  defaultValue,
  onReset,
}: {
  /** Valor por defecto del bot; si difiere y hay `onReset`, aparece el icono para volver a él. */
  defaultValue?: string;
  onReset?: () => void;
  value: string;
  onChange: (v: string) => void;
  fallbackSrc?: string;
  placeholder?: string;
  icons?: IconUrlMap | null;
  onFocusField?: (el: HTMLInputElement) => void;
}) {
  const t = useT();
  const ph = placeholder ?? t('builder.placeholders.urlOrVar');
  const previewSrc = resolvePreviewSrc(value, fallbackSrc, icons);
  const invalid = Boolean(value.trim()) && !isHttpUrl(value) && !isIconVar(value);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [previewSrc]);

  const showImg = Boolean(previewSrc) && !broken;
  const canReset = Boolean(onReset) && defaultValue !== undefined && value !== defaultValue;

  return (
    <div className="relative h-11">
      <div className="relative flex h-11 items-stretch gap-2">
        <span
          className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-lp-border-strong bg-lp-surface shadow-inner"
          title={t('builder.image.preview')}
          aria-hidden
        >
          {showImg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewSrc} alt="" className="h-full w-full object-cover" onError={() => setBroken(true)} />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-lp-accent">
              <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.7" />
              <circle cx="9" cy="10" r="1.6" fill="currentColor" />
              <path
                d="M4.5 16.5 9 12l3 3 3.5-4.5 4 5.5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
        <input
          type="text"
          className={`${inputClass} !h-11 !py-0 min-w-0 flex-1 ${invalid ? 'border-red-500/60' : ''}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => onFocusField?.(e.target)}
          onSelect={(e) => onFocusField?.(e.currentTarget)}
          onKeyUp={(e) => onFocusField?.(e.currentTarget)}
          onClick={(e) => onFocusField?.(e.currentTarget)}
          placeholder={ph}
          spellCheck={false}
          aria-label={t('builder.image.linkLabel')}
          aria-invalid={invalid}
          style={canReset ? { paddingRight: 36 } : undefined}
        />
        {canReset ? (
          <button
            type="button"
            onClick={onReset}
            title={
              defaultValue
                ? t('builder.image.resetOriginalNamed', { value: defaultValue })
                : t('builder.image.resetClear')
            }
            aria-label={t('builder.image.resetOriginal')}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-[var(--lp-muted)] transition hover:bg-white/[0.08] hover:text-white"
          >
            <Icons.reset size={14} />
          </button>
        ) : null}
      </div>
      {invalid ? (
        <p className="absolute top-full left-0 mt-1 text-xs text-red-300">{t('builder.image.invalidHint')}</p>
      ) : null}
    </div>
  );
}
