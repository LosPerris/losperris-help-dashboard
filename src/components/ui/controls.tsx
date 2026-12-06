'use client';

import type { ReactNode } from 'react';

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  compact = false,
  disabled = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
  compact?: boolean;
  disabled?: boolean;
}) {
  if (compact) {
    return (
      <button
        type="button"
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
            {checked ? 'Activo' : 'Off'}
          </span>
          <span
            role="switch"
            aria-checked={checked}
            className={`relative h-6 w-10 shrink-0 rounded-full transition ${checked ? 'bg-[var(--lp-accent)]' : 'bg-[var(--lp-muted-soft)]'}`}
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
    <label
      className={`flex items-center justify-between gap-4 rounded-xl border border-[var(--lp-border)] bg-lp-surface px-4 py-3 ${
        disabled
          ? 'cursor-not-allowed opacity-40'
          : 'cursor-pointer hover:border-[var(--lp-border-strong)]'
      }`}
    >
      <div>
        <div className="text-[11px] font-semibold tracking-[0.12em] text-[var(--lp-muted)] uppercase">{label}</div>
        {hint && <div className="mt-1 text-[13px] leading-snug text-[var(--lp-muted-soft)]">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-[var(--lp-accent)]' : 'bg-[var(--lp-muted-soft)]'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white transition ${checked ? 'translate-x-5' : ''}`}
        />
      </button>
    </label>
  );
}

export function ToggleGrid({ children }: { children: ReactNode }) {
  return <div className="lp-stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

/** Segmented control: Texto simple / Embed personalizado (estilo Nekotina). */
export function MessageFormatTabs({
  asEmbed,
  onAsEmbed,
  className = '',
}: {
  asEmbed: boolean;
  onAsEmbed: (v: boolean) => void;
  className?: string;
}) {
  const tabClass = (active: boolean) =>
    `flex-1 rounded-[0.7rem] px-3 py-2.5 text-center text-sm font-medium transition-colors duration-200 ${
      active
        ? 'border border-[var(--lp-border-strong)] bg-[var(--lp-raised)] text-white shadow-sm shadow-black/30'
        : 'border border-transparent text-[var(--lp-muted-soft)] hover:text-[var(--lp-muted)]'
    }`;

  return (
    <div
      role="radiogroup"
      aria-label="Estilo del mensaje"
      className={`flex gap-1 rounded-2xl bg-[var(--lp-sunken)] p-1.5 ${className}`}
    >
      <button
        type="button"
        role="radio"
        aria-checked={!asEmbed}
        onClick={() => onAsEmbed(false)}
        className={tabClass(!asEmbed)}
      >
        Texto simple
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={asEmbed}
        onClick={() => onAsEmbed(true)}
        className={tabClass(asEmbed)}
      >
        Embed personalizado
      </button>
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
          {selected ? 'Seleccionado' : 'Elegir'}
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
