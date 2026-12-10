'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from '@/components/I18nProvider';

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  const t = useT();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`flex min-h-[88px] flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
        disabled ? 'cursor-not-allowed opacity-40' : ''
      } ${
        checked
          ? 'border-[var(--lp-border-strong)] bg-lp-raised'
          : 'border-[var(--lp-border)] bg-lp-surface hover:border-[var(--lp-border-strong)]'
      }`}
    >
      <div>
        <div className={`text-sm font-medium ${checked ? 'text-white' : 'text-[var(--lp-text)]'}`}>{label}</div>
        {hint && <div className="mt-1 text-[12px] leading-snug text-[var(--lp-muted)]">{hint}</div>}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className={`text-[12px] font-medium ${checked ? 'text-white' : 'text-[var(--lp-muted)]'}`}>
          {checked ? t('toggle.on') : t('toggle.off')}
        </span>
        <span
          className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-200 ${checked ? 'bg-[var(--lp-accent)]' : 'bg-[var(--lp-muted-soft)]'}`}
        >
          <span
            data-on={checked ? 'true' : 'false'}
            className="lp-switch-knob absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm"
          />
        </span>
      </div>
    </button>
  );
}

export function ToggleGrid({ children }: { children: ReactNode }) {
  return <div className="lp-stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  fill = false,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { id: T; label: string }[];
  ariaLabel: string;
  /** Ocupa el ancho y usa botones más altos. El fondo sigue deslizándose. */
  fill?: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ left: 2, width: 0 });
  const labelKey = options.map((o) => o.label).join('|');

  useLayoutEffect(() => {
    const track = trackRef.current;
    const active = track?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!track || !active) return;
    const tr = track.getBoundingClientRect();
    const ar = active.getBoundingClientRect();
    setBox({ left: ar.left - tr.left, width: ar.width });
  }, [value, labelKey]);

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      className={
        fill
          ? 'relative flex w-full rounded-2xl border border-[var(--lp-border)] bg-[var(--lp-sunken)] p-1.5'
          : 'relative inline-flex rounded-full border border-[var(--lp-border)] bg-[var(--lp-sunken)] p-0.5'
      }
    >
      <span
        aria-hidden
        className={`lp-segment-pill pointer-events-none absolute bg-[var(--lp-raised)] shadow-sm ${
          fill ? 'top-1.5 bottom-1.5 rounded-[0.7rem]' : 'top-0.5 bottom-0.5 rounded-full'
        }`}
        style={{ left: box.left, width: box.width }}
      />
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.id)}
            className={`relative z-[1] font-medium transition-colors duration-300 ${
              fill ? 'flex-1 rounded-[0.7rem] px-3 py-2.5 text-center text-sm' : 'rounded-full px-3 py-1 text-xs'
            } ${selected ? 'text-white' : 'text-[var(--lp-muted)] hover:text-white'}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** Texto simple / Embed personalizado. Misma pastilla que el resto. */
export function MessageFormatTabs({
  asEmbed,
  onAsEmbed,
  className = '',
}: {
  asEmbed: boolean;
  onAsEmbed: (v: boolean) => void;
  className?: string;
}) {
  const t = useT();
  return (
    <div className={className}>
      <Segmented
        fill
        ariaLabel={t('format.style')}
        value={asEmbed ? 'embed' : 'text'}
        onChange={(id) => onAsEmbed(id === 'embed')}
        options={[
          { id: 'text', label: t('format.plain') },
          { id: 'embed', label: t('format.embed') },
        ]}
      />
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
  const t = useT();
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex min-h-[88px] flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
        selected
          ? 'border-[var(--lp-accent)]/45 bg-lp-raised ring-1 ring-[var(--lp-accent)]/25'
          : 'border-[var(--lp-border)] bg-lp-surface hover:border-[var(--lp-border-strong)]'
      }`}
    >
      <div>
        <div className="flex items-start gap-2">
          {accent && (
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: accent }} />
          )}
          <div className={`text-sm font-medium ${selected ? 'text-white' : 'text-[var(--lp-text)]'}`}>{label}</div>
        </div>
        {hint && <div className="mt-1.5 text-[11px] leading-snug text-[var(--lp-muted)]">{hint}</div>}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className={`text-[11px] font-medium ${selected ? 'text-[var(--lp-accent)]' : 'text-[var(--lp-muted)]'}`}>
          {selected ? t('common.selected') : t('common.choose')}
        </span>
        {trailing ?? (
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
              selected
                ? 'border-[var(--lp-accent)] bg-[var(--lp-accent)] text-white'
                : 'border-[var(--lp-border-strong)] text-transparent'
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
  return <div className={`lp-stagger grid gap-3 ${colClass}`}>{children}</div>;
}
