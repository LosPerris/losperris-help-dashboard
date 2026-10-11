'use client';

import { ReactNode, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { COLOR_PRESETS, normalizeHex } from '@/lib/guildConfig';

export function Card({ title, children, description }: { title?: string; description?: string; children: ReactNode }) {
  return (
    <section className="lp-card p-5 md:p-6">
      {(title || description) && (
        <div className="mb-5">
          {title && <h2 className="text-base font-semibold tracking-tight text-white md:text-lg">{title}</h2>}
          {description && <p className="mt-1 text-sm leading-relaxed text-[var(--lp-muted)]">{description}</p>}
        </div>
      )}
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  compact = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`flex min-h-[88px] flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
          checked
            ? 'border-white/15 bg-[#121214]'
            : 'border-white/10 bg-[#0a0a0b] hover:border-white/20'
        }`}
      >
        <div>
          <div className={`text-sm font-medium ${checked ? 'text-white' : 'text-zinc-200'}`}>{label}</div>
          {hint && <div className="mt-1 text-[12px] leading-snug text-zinc-300">{hint}</div>}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className={`text-[12px] font-medium ${checked ? 'text-white' : 'text-zinc-300'}`}>
            {checked ? 'Activo' : 'Off'}
          </span>
          <span
            role="switch"
            aria-checked={checked}
            className={`relative h-6 w-10 shrink-0 rounded-full transition ${checked ? 'bg-[var(--lp-accent)]' : 'bg-zinc-600'}`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition ${checked ? 'translate-x-4' : ''}`}
            />
          </span>
        </div>
      </button>
    );
  }

  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--lp-border)] bg-[#0a0a0b] px-4 py-3">
      <div>
        <div className="text-sm font-medium text-zinc-100">{label}</div>
        {hint && <div className="text-xs text-[var(--lp-muted)]">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-[var(--lp-accent)]' : 'bg-zinc-700'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white transition ${checked ? 'translate-x-5' : ''}`}
        />
      </button>
    </label>
  );
}

export function ToggleGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

function FormatChip({
  label,
  checked,
  disabled,
  onClick,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
        checked && !disabled
          ? 'border-white/15 bg-[#121214]'
          : 'border-white/10 bg-[#0a0a0b] hover:border-white/20'
      }`}
    >
      <span className={`text-sm font-medium ${checked && !disabled ? 'text-white' : 'text-zinc-200'}`}>{label}</span>
      <span
        className={`relative h-5 w-8 shrink-0 rounded-full transition ${
          checked && !disabled ? 'bg-[var(--lp-accent)]' : 'bg-zinc-600'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition ${
            checked && !disabled ? 'translate-x-3' : ''
          }`}
        />
      </span>
    </button>
  );
}

export function MessageFormatRow({
  asEmbed,
  onAsEmbed,
  thumbnail,
  onThumbnail,
  footerText,
  onFooterText,
  footerIcon,
  onFooterIcon,
  image,
  onImage,
  className = '',
}: {
  asEmbed: boolean;
  onAsEmbed: (v: boolean) => void;
  thumbnail: boolean;
  onThumbnail: (v: boolean) => void;
  footerText?: boolean;
  onFooterText?: (v: boolean) => void;
  footerIcon?: boolean;
  onFooterIcon?: (v: boolean) => void;
  image?: boolean;
  onImage?: (v: boolean) => void;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className}`}>
      <div className="inline-flex rounded-lg border border-white/10 bg-[#0a0a0b] p-0.5">
        <button
          type="button"
          onClick={() => onAsEmbed(true)}
          className={`rounded-md px-3 py-1.5 text-sm transition ${
            asEmbed ? 'bg-[var(--lp-accent)] text-black' : 'text-zinc-300 hover:text-white'
          }`}
        >
          Embed
        </button>
        <button
          type="button"
          onClick={() => onAsEmbed(false)}
          className={`rounded-md px-3 py-1.5 text-sm transition ${
            !asEmbed ? 'bg-[var(--lp-accent)] text-black' : 'text-zinc-300 hover:text-white'
          }`}
        >
          Texto
        </button>
      </div>
      {asEmbed && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <FormatChip label="Thumbnail" checked={thumbnail} onClick={() => onThumbnail(!thumbnail)} />
          {onFooterText && (
            <FormatChip
              label="Texto del footer"
              checked={footerText !== false}
              onClick={() => onFooterText(footerText === false)}
            />
          )}
          {onFooterIcon && (
            <FormatChip
              label="Icono del footer"
              checked={footerIcon !== false}
              onClick={() => onFooterIcon(footerIcon === false)}
            />
          )}
          {onImage && (
            <FormatChip label="Imagen" checked={image === true} onClick={() => onImage(image !== true)} />
          )}
        </div>
      )}
    </div>
  );
}

/** Selección única en tarjetas rectangulares (mismo look que Eventos). */
export function OptionCard({
  selected,
  onSelect,
  label,
  hint,
  accent,
  trailing,
}: {
  selected: boolean;
  onSelect: () => void;
  label: string;
  hint?: string;
  accent?: string;
  trailing?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex min-h-[88px] flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
        selected
          ? 'border-[var(--lp-accent)]/35 bg-[#121214] ring-1 ring-[var(--lp-accent)]/20'
          : 'border-white/10 bg-[#0a0a0b] hover:border-white/20'
      }`}
    >
      <div>
        <div className="flex items-start gap-2">
          {accent && (
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: accent }} />
          )}
          <div className={`text-sm font-medium ${selected ? 'text-white' : 'text-zinc-200'}`}>{label}</div>
        </div>
        {hint && <div className="mt-1.5 text-[11px] leading-snug text-zinc-500">{hint}</div>}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className={`text-[11px] font-medium ${selected ? 'text-[var(--lp-accent)]' : 'text-zinc-500'}`}>
          {selected ? 'Seleccionado' : 'Elegir'}
        </span>
        {trailing ?? (
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
              selected
                ? 'border-[var(--lp-accent)] bg-[var(--lp-accent)] text-black'
                : 'border-white/15 text-transparent'
            }`}
          >
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden>
              <path d="M2.5 6.5 5 9l4.5-5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
      </div>
    </button>
  );
}

export function OptionGrid({ children, cols = 3 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  const colClass =
    cols === 2 ? 'sm:grid-cols-2' : cols === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3';
  return <div className={`grid gap-3 ${colClass}`}>{children}</div>;
}

export function Field({
  label,
  children,
  hint,
  subtitle,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  subtitle?: string;
}) {
  return (
    <div className="block space-y-2">
      <div>
        <div className="lp-field-label text-sm font-semibold text-white">{label}</div>
        {subtitle && <p className="mt-0.5 text-xs leading-relaxed text-zinc-300">{subtitle}</p>}
      </div>
      {children}
      {hint && <p className="text-xs text-[var(--lp-muted)]">{hint}</p>}
    </div>
  );
}

const VAR_HINTS: Record<string, string> = {
  user: 'Mención del usuario',
  guild: 'Nombre del servidor',
  reason: 'Motivo de la acción',
  duration: 'Duración del castigo',
  count: 'Nº de advertencias',
  threshold: 'Umbral de auto-ban',
  userId: 'ID del usuario',
};

export function VariableChips({
  vars,
  onInsert,
}: {
  vars: string;
  onInsert?: (token: string) => void;
}) {
  const tokens = vars.match(/\{\{\w+\}\}/g) || [];
  if (!tokens.length) return null;
  return (
    <div className="rounded-xl border border-white/[0.06] bg-black/25 px-3.5 py-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">Variables</span>
        {onInsert && <span className="text-[10px] text-zinc-600">Clic para insertar</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {tokens.map((token) => {
          const key = token.replace(/[{}]/g, '');
          const hint = VAR_HINTS[key] || key;
          const className = `group inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-accent)]/25 bg-[var(--lp-accent-soft)] px-2.5 py-1.5 text-left transition ${
            onInsert ? 'cursor-pointer hover:border-[var(--lp-accent)]/50 hover:bg-[var(--lp-accent)]/25' : ''
          }`;
          const inner = (
            <>
              <code className="font-mono text-[12px] font-semibold text-[var(--lp-accent)]">{token}</code>
              <span className="text-[10px] text-zinc-400 group-hover:text-zinc-300">{hint}</span>
            </>
          );
          if (onInsert) {
            return (
              <button key={token} type="button" title={hint} className={className} onClick={() => onInsert(token)}>
                {inner}
              </button>
            );
          }
          return (
            <span key={token} title={hint} className={className}>
              {inner}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export const inputClass = 'lp-input';

export function NumberInput({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  function clamp(n: number) {
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function commit(raw: string) {
    const next = clamp(parseInt(raw, 10));
    setDraft(String(next));
    if (next !== value) onChange(next);
  }

  return (
    <div className="relative">
      <input
        type="text"
        inputMode="numeric"
        className={`${inputClass} pr-11`}
        value={draft}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
          setDraft(digits);
          const n = parseInt(digits, 10);
          if (n >= min && n <= max) onChange(n);
        }}
        onBlur={() => commit(draft)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit(draft);
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            onChange(clamp(value + 1));
          }
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            onChange(clamp(value - 1));
          }
        }}
      />
      <div className="absolute top-1 right-1 bottom-1 flex w-8 flex-col overflow-hidden rounded-md bg-[var(--lp-accent)]">
        <button
          type="button"
          aria-label="Subir"
          className="flex flex-1 items-center justify-center text-black hover:bg-[var(--lp-accent-hover)]"
          onClick={() => onChange(clamp(value + 1))}
        >
          <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden>
            <path d="M1 5 5 1l4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="Bajar"
          className="flex flex-1 items-center justify-center border-t border-black/20 text-black hover:bg-[var(--lp-accent-hover)]"
          onClick={() => onChange(clamp(value - 1))}
        >
          <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden>
            <path d="M1 1 5 5l4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** Discord: título ≤256, descripción ≤4096. UI: altura acotada. */
export const LIMITS = {
  title: 256,
  description: 2000,
  short: 500,
} as const;

export function LimitedInput({
  value,
  onChange,
  max = LIMITS.title,
  placeholder,
  className = inputClass,
}: {
  value: string;
  onChange: (v: string) => void;
  max?: number;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div>
      <input
        className={className}
        value={value}
        maxLength={max}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.slice(0, max))}
      />
      <div className="mt-1 text-right text-[11px] text-zinc-500">
        {value.length}/{max}
      </div>
    </div>
  );
}

export function LimitedTextarea({
  value,
  onChange,
  max = LIMITS.description,
  placeholder,
  rows = 4,
  className = inputClass,
}: {
  value: string;
  onChange: (v: string) => void;
  max?: number;
  placeholder?: string;
  rows?: number;
  className?: string;
}) {
  return (
    <div>
      <textarea
        className={`${className} min-h-24 max-h-40 resize-y overflow-y-auto`}
        value={value}
        maxLength={max}
        rows={rows}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.slice(0, max))}
      />
      <div className="mt-1 text-right text-[11px] text-zinc-500">
        {value.length}/{max}
      </div>
    </div>
  );
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const raw = hex.replace('#', '');
  const r = parseInt(raw.slice(0, 2), 16) / 255;
  const g = parseInt(raw.slice(2, 4), 16) / 255;
  const b = parseInt(raw.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** Selector de color propio (sin picker nativo del navegador). */
export function ColorPicker({
  value,
  onChange,
  fallback = '#ff6b00',
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  fallback?: string;
  disabled?: boolean;
}) {
  const hex = normalizeHex(value, fallback);
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState(() => hexToHsv(hex));
  const [draftHex, setDraftHex] = useState(hex);
  const root = useRef<HTMLDivElement>(null);
  const svRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const next = normalizeHex(value, fallback);
    setDraftHex(next);
    setHsv(hexToHsv(next));
  }, [value, fallback]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  function commitHsv(next: { h: number; s: number; v: number }) {
    setHsv(next);
    const out = hsvToHex(next.h, next.s, next.v);
    setDraftHex(out);
    onChange(out);
  }

  function pickSv(clientX: number, clientY: number) {
    const el = svRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const v = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
    commitHsv({ ...hsv, s, v });
  }

  function onSvPointer(e: ReactPointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pickSv(e.clientX, e.clientY);
  }

  const hueColor = hsvToHex(hsv.h, 1, 1);

  return (
    <div className={`relative space-y-1.5 ${disabled ? 'opacity-40' : ''}`} ref={root}>
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
          className="relative w-12 shrink-0 overflow-hidden rounded-[var(--lp-radius)] border border-white/15 shadow-inner"
          style={{ background: hex }}
          title="Elegir color"
          aria-expanded={open}
        />
        <input
          className={`${inputClass} min-w-0 flex-1 font-mono uppercase disabled:cursor-not-allowed`}
          disabled={disabled}
          value={draftHex}
          maxLength={7}
          onChange={(e) => {
            let v = e.target.value.trim();
            if (v && !v.startsWith('#')) v = `#${v}`;
            v = v.slice(0, 7);
            setDraftHex(v);
            if (/^#[0-9a-fA-F]{6}$/.test(v)) {
              const n = normalizeHex(v, fallback);
              setHsv(hexToHsv(n));
              onChange(n);
            }
          }}
          placeholder={fallback}
          aria-label="Color hexadecimal"
        />
      </div>

      {open && (
        <div className="absolute z-40 mt-1 w-[260px] space-y-3 rounded-[var(--lp-radius-lg)] border border-white/[0.07] bg-[#060607] p-3 shadow-2xl shadow-black/80">
          <div
            ref={svRef}
            className="relative h-36 w-full cursor-crosshair touch-none rounded-lg"
            style={{
              background: `
                linear-gradient(to top, #000, transparent),
                linear-gradient(to right, #fff, ${hueColor})
              `,
            }}
            onPointerDown={onSvPointer}
            onPointerMove={(e) => {
              if (e.buttons === 1) pickSv(e.clientX, e.clientY);
            }}
          >
            <span
              className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                background: hex,
              }}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-medium tracking-wide text-zinc-500 uppercase">Tono</label>
            <input
              type="range"
              min={0}
              max={360}
              value={Math.round(hsv.h)}
              onChange={(e) => commitHsv({ ...hsv, h: Number(e.target.value) })}
              className="lp-hue-range h-2.5 w-full cursor-pointer appearance-none rounded-full"
              style={{
                background:
                  'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
              }}
            />
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] font-medium tracking-wide text-zinc-500 uppercase">Presets</div>
            <div className="grid grid-cols-6 gap-1.5">
              {COLOR_PRESETS.map((c) => {
                const active = normalizeHex(c, fallback) === hex;
                return (
                  <button
                    key={c}
                    type="button"
                    title={c}
                    onClick={() => {
                      const n = normalizeHex(c, fallback);
                      setHsv(hexToHsv(n));
                      setDraftHex(n);
                      onChange(n);
                    }}
                    className={`h-7 rounded-md border transition ${
                      active ? 'border-white ring-1 ring-[var(--lp-accent)]' : 'border-white/10 hover:border-white/25'
                    }`}
                    style={{ background: c }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      <p className="text-[11px] text-zinc-500">Pulsa el cuadro o escribe un hex.</p>
    </div>
  );
}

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
          className="relative flex w-12 shrink-0 items-center justify-center overflow-hidden rounded-[var(--lp-radius)] border border-white/15 bg-[#0a0a0b] shadow-inner"
          title="Vista de la imagen"
          aria-hidden
        >
          {!broken ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewSrc}
              alt=""
              className="h-full w-full object-cover"
              onError={() => setBroken(true)}
            />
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
      <p className={`text-[11px] ${invalid ? 'text-red-300' : 'text-zinc-500'}`}>
        {invalid
          ? 'Link no válido: debe empezar con https://'
          : 'Se guarda el enlace, no el archivo. Vacío = imagen de ejemplo.'}
      </p>
    </div>
  );
}

function saveBarTone(message: string | null | undefined) {
  if (!message) return 'neutral' as const;
  const lower = message.toLowerCase();
  if (lower.includes('error') || lower.includes('inválid') || lower.includes('fall') || lower.includes('red')) {
    return 'error' as const;
  }
  if (lower === 'sin cambios') return 'info' as const;
  if (lower === 'guardado' || lower.includes('guardado')) return 'success' as const;
  return 'success' as const;
}

function saveBarLabel(message: string | null | undefined, saving: boolean, dirty: boolean) {
  if (saving) return 'Guardando…';
  if (message) {
    const lower = message.toLowerCase();
    if (lower === 'guardado') return 'Cambios guardados';
    if (lower === 'sin cambios') return 'Sin cambios que guardar';
    return message;
  }
  if (dirty) return 'Hay cambios sin guardar';
  return '';
}

export function SaveBar({
  dirty,
  saving,
  message,
  onSave,
  onReset,
  onClearMessage,
}: {
  dirty: boolean;
  saving: boolean;
  message?: string | null;
  onSave: () => void;
  onReset: () => void;
  onClearMessage?: () => void;
}) {
  const tone = saveBarTone(message);

  useEffect(() => {
    if (!message || dirty || saving || tone === 'error') return;
    const t = window.setTimeout(() => onClearMessage?.(), 3200);
    return () => window.clearTimeout(t);
  }, [message, dirty, saving, tone, onClearMessage]);

  if (!dirty && !message && !saving) return null;

  const borderColor =
    tone === 'error' ? '#ed4245' : tone === 'success' && !dirty ? '#3ba55d' : 'var(--lp-accent)';
  const textClass =
    tone === 'error'
      ? 'text-red-300'
      : tone === 'success' && !dirty
        ? 'text-emerald-300'
        : 'text-zinc-200';
  const saved = tone === 'success' && !dirty && !saving;

  return (
    <div
      key={saved ? `saved-${message}` : 'edit'}
      className={`sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-[var(--lp-radius-lg)] border-2 bg-[var(--lp-bg-card)] px-4 py-3 ${saved ? 'lp-save-pop' : ''}`}
      style={{ borderColor }}
    >
      <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
        <span className={`text-sm ${textClass}`}>{saveBarLabel(message, saving, dirty)}</span>
        <div className="flex gap-2">
          {dirty ? (
            <>
              <button type="button" onClick={onReset} className="lp-btn-ghost" disabled={saving}>
                Descartar
              </button>
              <button type="button" onClick={onSave} disabled={saving || !dirty} className="lp-btn-primary disabled:opacity-50">
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </>
          ) : tone === 'error' ? (
            <button type="button" onClick={() => onClearMessage?.()} className="lp-btn-ghost">
              Cerrar
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}


export function PageHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-7">
      <h1 className="text-[1.65rem] font-semibold tracking-[-0.02em] text-white md:text-[1.85rem]">{title}</h1>
      {description && (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--lp-muted)] md:text-[15px]">{description}</p>
      )}
    </div>
  );
}
