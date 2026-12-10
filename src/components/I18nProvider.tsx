'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getMessages, translate, type Locale, type Messages } from '@/i18n';
import { readPanelLocale, writePanelLocale } from '@/i18n/panelLocale';
import { browserLocale, isLocale } from '@/i18n/types';

type I18nValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  messages: Messages;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('es');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLocaleState(readPanelLocale());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = locale;
  }, [locale, ready]);

  const setLocale = useCallback((next: Locale) => {
    if (!isLocale(next)) return;
    writePanelLocale(next);
    setLocaleState(next);
  }, []);

  const messages = useMemo(() => getMessages(locale), [locale]);
  const tFn = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(messages, key, vars),
    [messages],
  );

  const value = useMemo(
    () => ({ locale, setLocale, messages, t: tFn }),
    [locale, setLocale, messages, tFn],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}

/** Prefers provider locale; outside a provider uses saved panel locale / browser. */
export function useT() {
  const ctx = useContext(I18nContext);
  return useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      if (ctx) return ctx.t(key, vars);
      const fallback =
        typeof window !== 'undefined' ? readPanelLocale() : browserLocale();
      return translate(getMessages(fallback), key, vars);
    },
    [ctx],
  );
}

export function useLocale() {
  const ctx = useContext(I18nContext);
  return ctx?.locale ?? 'es';
}

export function useSetLocale() {
  return useI18n().setLocale;
}
