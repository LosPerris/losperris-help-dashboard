'use client';

import { useEffect, useState } from 'react';
import { inputClass } from './inputs';

function resolvePreviewSrc(raw: string, fallback: string) {
  try {
    const url = new URL(raw.trim());
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    /* fallback below */
  }
  return fallback;
}

/** Misma fila que ColorPicker: cuadrado + input + hint. */
export function ImageUrlInput({
  value,
  onChange,
  fallbackSrc = '/back.png',
  placeholder = 'https://… (vacío = ejemplo)',
}: {
  value: string;
  onChange: (v: string) => void;
  fallbackSrc?: string;
  placeholder?: string;
}) {
  const previewSrc = resolvePreviewSrc(value, fallbackSrc);
  const invalid = Boolean(value.trim()) && previewSrc === fallbackSrc;
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [previewSrc]);

  return (
    <div className="relative space-y-1.5">
      <div className="flex items-stretch gap-2">
        <span
          className="relative flex w-12 shrink-0 items-center justify-center overflow-hidden rounded-[var(--lp-radius)] border border-[var(--lp-border-strong)] bg-lp-surface shadow-inner"
          title="Vista de la imagen"
          aria-hidden
        >
          {!broken ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewSrc} alt="" className="h-full w-full object-cover" onError={() => setBroken(true)} />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-[var(--lp-accent)]">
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
          type="url"
          className={`${inputClass} min-w-0 flex-1 ${invalid ? 'border-red-500/60' : ''}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          spellCheck={false}
          aria-label="Link de imagen"
          aria-invalid={invalid}
        />
      </div>
      <p className={`text-[11px] ${invalid ? 'text-red-300' : 'text-[var(--lp-muted)]'}`}>
        {invalid
          ? 'Link no válido: debe empezar con https://'
          : 'Se guarda el enlace, no el archivo. Vacío = imagen de ejemplo.'}
      </p>
    </div>
  );
}
