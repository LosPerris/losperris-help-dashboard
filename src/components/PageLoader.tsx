'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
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

/** Overlay fijo: siempre el mismo tamaño y centro del panel principal. */
export function PageLoader({ active }: { active: boolean }) {
  return (
    <div
      aria-hidden={!active}
      className={`absolute inset-0 z-30 flex items-center justify-center bg-[rgba(5,5,5,0.55)] backdrop-blur-[2px] transition-opacity duration-150 ${
        active ? 'pointer-events-none opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <LoaderCard />
    </div>
  );
}

type SectionLoadingApi = {
  loading: boolean;
  begin: () => void;
  end: () => void;
};

const SectionLoadingContext = createContext<SectionLoadingApi | null>(null);

export function SectionLoadingProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0);

  const begin = useCallback(() => setCount((c) => c + 1), []);
  const end = useCallback(() => setCount((c) => Math.max(0, c - 1)), []);

  const value = useMemo(
    () => ({ loading: count > 0, begin, end }),
    [count, begin, end]
  );

  return <SectionLoadingContext.Provider value={value}>{children}</SectionLoadingContext.Provider>;
}

export function useSectionLoading() {
  return useContext(SectionLoadingContext)?.loading ?? false;
}

/** Las páginas lo montan mientras cargan: el overlay del layout es el único loader. */
export function SectionLoader() {
  const ctx = useContext(SectionLoadingContext);
  const begin = ctx?.begin;
  const end = ctx?.end;

  useEffect(() => {
    begin?.();
    return () => end?.();
  }, [begin, end]);

  return null;
}

/** Solo para pantallas fuera del layout de guild (picker de servidores). */
export function StandaloneLoader() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <LoaderCard />
    </div>
  );
}

/** Tracks in-app navigations. */
export function useRouteLoading() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    // Mantener un instante al cambiar ruta para que SectionLoader tome el relevo sin salto
    const t = setTimeout(() => setLoading(false), 120);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('http') || href.startsWith('/api') || href.startsWith('#')) return;
      if (anchor.target === '_blank') return;
      if (href === pathname) return;
      if (!href.startsWith('/dashboard/')) return;
      setLoading(true);
      startTransition(() => {
        /* next navigation */
      });
    }
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [pathname, startTransition]);

  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 4000);
    return () => clearTimeout(t);
  }, [loading]);

  return loading;
}
