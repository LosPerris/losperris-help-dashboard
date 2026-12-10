'use client';

import { MenuDropdown } from './Dropdown';
import { Icons } from './Icons';
import { useI18n } from './I18nProvider';
import { isLocale, type Locale } from '@/i18n/types';

function FlagCr({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 24" className={className} aria-hidden focusable="false">
      <rect width="36" height="24" rx="2" fill="#002B7F" />
      <rect y="4.5" width="36" height="15" fill="#fff" />
      <rect y="8" width="36" height="8" fill="#CE1126" />
    </svg>
  );
}

function FlagUs({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 24" className={className} aria-hidden focusable="false">
      <rect width="36" height="24" rx="2" fill="#B22234" />
      <rect y="1.85" width="36" height="1.85" fill="#fff" />
      <rect y="5.54" width="36" height="1.85" fill="#fff" />
      <rect y="9.23" width="36" height="1.85" fill="#fff" />
      <rect y="12.92" width="36" height="1.85" fill="#fff" />
      <rect y="16.62" width="36" height="1.85" fill="#fff" />
      <rect y="20.31" width="36" height="1.85" fill="#fff" />
      <rect width="14.4" height="12.92" fill="#3C3B6E" />
      {[0, 1, 2, 3, 4].map((row) =>
        Array.from({ length: row % 2 === 0 ? 6 : 5 }).map((_, i) => (
          <circle
            key={`${row}-${i}`}
            cx={1.2 + (row % 2 === 0 ? 0 : 1.1) + i * 2.2}
            cy={1.3 + row * 2.3}
            r="0.55"
            fill="#fff"
          />
        )),
      )}
    </svg>
  );
}

const OPTIONS: {
  id: Locale;
  labelKey: string;
  Flag: typeof FlagCr;
}[] = [
  { id: 'es', labelKey: 'general.spanish', Flag: FlagCr },
  { id: 'en', labelKey: 'general.english', Flag: FlagUs },
];

export function LocaleSwitch() {
  const { locale, setLocale, t } = useI18n();
  const current = OPTIONS.find((o) => o.id === locale) ?? OPTIONS[0];
  const CurrentFlag = current.Flag;

  function choose(next: Locale) {
    if (!isLocale(next) || next === locale) return;
    setLocale(next);
  }

  return (
    <MenuDropdown
      align="right"
      compact
      trigger={
        <>
          <CurrentFlag className="h-3.5 w-[21px] shrink-0 overflow-hidden rounded-[2px]" />
          <span className="sr-only">{t('panelLang.label')}</span>
        </>
      }
      items={OPTIONS.map((opt) => {
        const Flag = opt.Flag;
        return {
          id: opt.id,
          label: t(opt.labelKey),
          icon: (
            <span className="inline-flex items-center gap-1.5">
              <Flag className="h-3.5 w-[21px] overflow-hidden rounded-[2px]" />
              {opt.id === locale ? <Icons.check size={12} className="text-[var(--lp-accent)]" /> : null}
            </span>
          ),
          onClick: () => choose(opt.id),
        };
      })}
    />
  );
}
