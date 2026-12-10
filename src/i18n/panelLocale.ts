import { browserLocale, isLocale, type Locale } from './types';

export const PANEL_LOCALE_KEY = 'lp-panel-locale';

export function readPanelLocale(): Locale {
  if (typeof window === 'undefined') return 'es';
  try {
    const stored = window.localStorage.getItem(PANEL_LOCALE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    /* ignore */
  }
  return browserLocale();
}

export function writePanelLocale(locale: Locale) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PANEL_LOCALE_KEY, locale);
  } catch {
    /* ignore */
  }
}
