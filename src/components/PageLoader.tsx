'use client';

import { BrandMark } from './Brand';
import { useT } from './I18nProvider';

function LoaderCard() {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-full bg-[var(--lp-accent)]/20" />
        <BrandMark size={56} />
      </div>
      <div className="h-1 w-28 overflow-hidden rounded-full bg-white/[0.12]">
        <div className="lp-loader-bar h-full w-1/2 rounded-full bg-[var(--lp-accent)]" />
      </div>
      <p className="text-xs text-[var(--lp-muted)]">{t('common.loading')}</p>
    </div>
  );
}

/** Solo para pantallas fuera del layout de guild (picker de servidores). */
export function StandaloneLoader() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <LoaderCard />
    </div>
  );
}

/** Inline soft loader for a section — does not blank the sidebar/header. */
export function SectionLoader() {
  return (
    <div className="lp-enter-fade flex min-h-[calc(100dvh-6.5rem)] w-full items-center justify-center">
      <LoaderCard />
    </div>
  );
}

