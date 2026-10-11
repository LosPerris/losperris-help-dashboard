'use client';

import { useEffect, useState } from 'react';

export const inputClass = 'lp-input';

/** Discord: título ≤256, descripción ≤4096. UI: altura acotada. */
export const LIMITS = {
  title: 256,
  description: 2000,
  short: 500,
} as const;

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
    <div className="relative w-full min-w-0">
      <input
        type="text"
        inputMode="numeric"
        className={`${inputClass} w-full min-w-0 pr-11 tabular-nums`}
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
          className="flex flex-1 items-center justify-center text-white hover:bg-[var(--lp-accent-hover)]"
          onClick={() => onChange(clamp(value + 1))}
        >
          <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden>
            <path d="M1 5 5 1l4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="Bajar"
          className="flex flex-1 items-center justify-center border-t border-white/25 text-white hover:bg-[var(--lp-accent-hover)]"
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

function CharCount({ value, max }: { value: string; max: number }) {
  return (
    <div className="mt-1 text-right text-[11px] text-zinc-500">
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
