import { en } from './messages/en';
import { es } from './messages/es';
import { translate } from './t';
import { browserLocale, isLocale, type Locale, type Messages } from './types';

export type { Locale, Messages };
export { browserLocale, isLocale, translate };

const DICTS: Record<Locale, Messages> = {
  es: es as unknown as Messages,
  en: en as unknown as Messages,
};

export function getMessages(locale: Locale): Messages {
  return DICTS[isLocale(locale) ? locale : 'es'];
}

export function t(locale: Locale, key: string, vars?: Record<string, string | number>): string {
  return translate(getMessages(locale), key, vars);
}
