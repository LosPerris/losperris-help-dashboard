'use client';

import type { ReactNode } from 'react';
import { I18nProvider } from './I18nProvider';

/** Same panel-locale preference as the guild shell (localStorage). */
export function BrowserI18n({ children }: { children: ReactNode }) {
  return <I18nProvider>{children}</I18nProvider>;
}
