'use client';

import type { ReactNode } from 'react';

/** Línea de encabezado: casi a todo el ancho, sin tocar del todo los bordes. */
export function SectionRule({ className = '' }: { className?: string }) {
  return (
    <div className={`px-1 ${className}`} aria-hidden>
      <div className="h-px bg-[var(--lp-border-strong)]" />
    </div>
  );
}

export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="lp-enter mb-7">
      <h1 className="text-[1.65rem] font-semibold tracking-[-0.02em] text-white md:text-[1.85rem]">{title}</h1>
      {description && (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--lp-muted)] md:text-[15px]">{description}</p>
      )}
      <SectionRule className="mt-4" />
    </div>
  );
}

export function Card({
  title,
  children,
  description,
  actions,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="lp-card p-6 md:p-8">
      {(title || description || actions) && (
        <div className="mb-6 md:mb-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              {title && <h2 className="text-lg font-semibold tracking-tight text-white md:text-xl">{title}</h2>}
              {description && (
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--lp-muted)]">{description}</p>
              )}
            </div>
            {actions && (
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 pt-0.5">{actions}</div>
            )}
          </div>
          <SectionRule className="mt-4" />
        </div>
      )}
      <div className="space-y-6">{children}</div>
    </section>
  );
}

export function Field({
  label,
  children,
  hint,
  subtitle,
  inGrid = false,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  subtitle?: string;
  /** Reserva 2 líneas de subtítulo para que los inputs queden alineados en columnas. */
  inGrid?: boolean;
}) {
  return (
    <div className="flex h-full w-full min-w-0 flex-col gap-3">
      <div className="space-y-1">
        <div className="lp-field-label text-[11px] font-semibold tracking-[0.12em] text-[var(--lp-muted)] uppercase">
          {label}
        </div>
        {(subtitle || inGrid) && (
          <p
            className={`text-[13px] leading-snug text-[var(--lp-muted-soft)] ${inGrid ? 'min-h-[2.6rem]' : ''}`}
          >
            {subtitle || '\u00a0'}
          </p>
        )}
      </div>
      <div className="mt-auto w-full min-w-0">{children}</div>
      {hint ? (
        <p className="text-xs leading-snug text-[var(--lp-muted-soft)]">{hint}</p>
      ) : null}
    </div>
  );
}
