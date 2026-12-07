'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

/** Línea de encabezado: casi a todo el ancho, sin tocar del todo los bordes. */
export function SectionRule({ className = '' }: { className?: string }) {
  return (
    <div className={`px-1 ${className}`} aria-hidden>
      <div className="h-px bg-[var(--lp-border-strong)]" />
    </div>
  );
}

export function PageHeader({
  title,
  description,
  kicker,
  stats,
}: {
  title: string;
  description?: string;
  kicker?: string;
  stats?: { label: string; value: string }[];
}) {
  return (
    <div className="lp-enter mb-7">
      {kicker && (
        <p className="mb-2 text-[11px] font-semibold tracking-[0.16em] text-[var(--lp-accent)] uppercase">{kicker}</p>
      )}
      <h1 className="text-[1.65rem] font-semibold tracking-[-0.02em] text-[var(--lp-text)] md:text-[1.85rem]">{title}</h1>
      {description && (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--lp-muted)] md:text-[15px]">{description}</p>
      )}
      {stats && stats.length > 0 && (
        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-sunken)] px-3 py-2.5"
            >
              <dt className="text-[11px] font-medium tracking-wide text-[var(--lp-muted-soft)] uppercase">{s.label}</dt>
              <dd className="mt-0.5 truncate text-sm font-semibold text-[var(--lp-text)]">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <SectionRule className="mt-4" />
    </div>
  );
}

/** Aviso dentro de una tarjeta: icono, frase y el destino en color. */
/** Enlace dentro de texto: naranja, subrayado siempre visible, foco accesible. */
export const inlineLinkClass =
  'font-medium text-[var(--lp-accent)] underline decoration-[var(--lp-accent)]/50 decoration-1 underline-offset-[3px] rounded-sm transition hover:text-[var(--lp-accent-hover)] hover:decoration-[var(--lp-accent-hover)] hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-accent)]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lp-bg)]';

/** Aviso informativo: el contenedor no es clicable; solo el texto del enlace. */
export function HintLink({
  href,
  description,
  action,
}: {
  href: string;
  description: string;
  action: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-sunken)] px-3.5 py-3 text-sm leading-relaxed text-[var(--lp-muted)]">
      <span
        className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-[var(--lp-border-strong)] text-[11px] leading-none text-[var(--lp-muted)]"
        aria-hidden
      >
        i
      </span>
      <span>
        {description}{' '}
        <Link href={href} prefetch={false} className={inlineLinkClass}>
          {action}
        </Link>
        .
      </span>
    </div>
  );
}

export function Card({
  title,
  children,
  description,
  actions,
  variant = 'default',
}: {
  title?: string;
  /** flat: superficie sólida con borde fino, sin sombra ni brillo. */
  variant?: 'default' | 'flat';
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      className={
        variant === 'flat'
          ? 'rounded-2xl border border-[var(--lp-border)] bg-lp-card p-5 md:p-6'
          : 'lp-card p-6 md:p-8'
      }
    >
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
      <div className="space-y-4">{children}</div>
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
    <div className="flex h-full w-full min-w-0 flex-col gap-1.5">
      <div className="space-y-0.5">
        <div className="lp-field-label text-[11px] font-semibold tracking-[0.12em] text-[var(--lp-muted)] uppercase">
          {label}
        </div>
        {subtitle ? (
          <p
            className={`text-[13px] leading-snug text-[var(--lp-muted-soft)] ${inGrid ? 'min-h-[2.6rem]' : ''}`}
          >
            {subtitle}
          </p>
        ) : inGrid ? (
          <p className="min-h-0 text-[13px] leading-snug" aria-hidden>
            {'\u00a0'}
          </p>
        ) : null}
      </div>
      <div className={inGrid ? 'mt-auto w-full min-w-0' : 'w-full min-w-0'}>{children}</div>
      {hint ? (
        <p className="text-xs leading-snug text-[var(--lp-muted-soft)]">{hint}</p>
      ) : null}
    </div>
  );
}
