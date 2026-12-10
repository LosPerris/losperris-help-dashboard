'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/components/I18nProvider';

export const inputClass = 'lp-input';

/** Discord: título ≤256, descripción ≤4096. UI: altura acotada. */
export const LIMITS = {
  title: 256,
  description: 2000,
  short: 500,
} as const;

function StepIcon({ dir }: { dir: 'up' | 'down' }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="shrink-0">
      {dir === 'up' ? (
        <path
          d="M2.5 7.5 6 4l3.5 3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M2.5 4.5 6 8l3.5-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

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
  const t = useT();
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

  const atMin = value <= min;
  const atMax = value >= max;

  return (
    <div className="flex w-full min-w-0 items-stretch gap-1.5">
      <input
        type="text"
        inputMode="numeric"
        className={`${inputClass} min-w-0 flex-1 tabular-nums`}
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
      <div className="flex w-10 shrink-0 flex-col overflow-hidden rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-surface)]">
        <button
          type="button"
          aria-label={t('builder.number.increment')}
          disabled={atMax}
          className="flex flex-1 items-center justify-center text-[var(--lp-muted)] transition hover:bg-[var(--lp-nav-active)] hover:text-[var(--lp-accent)] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[var(--lp-muted)]"
          onClick={() => onChange(clamp(value + 1))}
        >
          <StepIcon dir="up" />
        </button>
        <div className="h-px bg-[var(--lp-border)]" aria-hidden />
        <button
          type="button"
          aria-label={t('builder.number.decrement')}
          disabled={atMin}
          className="flex flex-1 items-center justify-center text-[var(--lp-muted)] transition hover:bg-[var(--lp-nav-active)] hover:text-[var(--lp-accent)] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[var(--lp-muted)]"
          onClick={() => onChange(clamp(value - 1))}
        >
          <StepIcon dir="down" />
        </button>
      </div>
    </div>
  );
}

function CharCount({ value, max }: { value: string; max: number }) {
  return (
    <div className="mt-1 text-right text-[11px] text-[var(--lp-muted)]">
      {value.length}/{max}
    </div>
  );
}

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
      <CharCount value={value} max={max} />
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
      <CharCount value={value} max={max} />
    </div>
  );
}
