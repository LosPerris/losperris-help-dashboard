'use client';

import { type ReactNode } from 'react';
import { BrandMark } from './Brand';

function LoaderCard() {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-full bg-[var(--lp-accent)]/20" />
        <BrandMark size={56} />
      </div>
      <div className="h-1 w-28 overflow-hidden rounded-full bg-white/10">
        <div className="lp-loader-bar h-full w-1/2 rounded-full bg-[var(--lp-accent)]" />
      </div>
      <p className="text-xs text-zinc-400">Cargando…</p>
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
    <div className="flex min-h-[calc(100dvh-6.5rem)] w-full items-center justify-center">
      <LoaderCard />
    </div>
  );
}

/** Kept for compatibility; guild layout no longer uses a full-screen overlay. */
export function PageLoader({ active }: { active: boolean }) {
  if (!active) return null;
  return null;
}

export function SectionLoadingProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useSectionLoading() {
  return false;
}

export function useRouteLoading() {
  return false;
}
