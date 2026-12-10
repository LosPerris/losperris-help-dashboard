export type Locale = 'es' | 'en';

export type Messages = typeof import('./messages/es').es;

export function isLocale(v: unknown): v is Locale {
  return v === 'es' || v === 'en';
}

export function browserLocale(): Locale {
  if (typeof navigator === 'undefined') return 'es';
  return navigator.language.toLowerCase().startsWith('en') ? 'en' : 'es';
}
