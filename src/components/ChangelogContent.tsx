'use client';

import Link from 'next/link';
import { BrandLockup } from '@/components/Brand';
import { BrowserI18n } from '@/components/BrowserI18n';
import { useT } from '@/components/I18nProvider';

function splitItems(raw: string) {
  return raw
    .split('||')
    .map((s) => s.trim())
    .filter(Boolean);
}

function ChangeGroup({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="mt-5">
      <h3 className="text-[11px] font-semibold tracking-[0.14em] text-[var(--lp-accent)] uppercase">{title}</h3>
      <ul className="mt-2.5 space-y-2">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-sm leading-relaxed text-[var(--lp-muted)]">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--lp-accent)]" aria-hidden />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ChangelogInner() {
  const t = useT();
  const entries = [
    {
      date: t('changelog.e0date'),
      title: t('changelog.e0title'),
      bot: splitItems(t('changelog.e0bot')),
      panel: splitItems(t('changelog.e0panel')),
    },
    {
      date: t('changelog.e1date'),
      title: t('changelog.e1title'),
      bot: splitItems(t('changelog.e1bot')),
      panel: splitItems(t('changelog.e1panel')),
    },
    {
      date: t('changelog.e2date'),
      title: t('changelog.e2title'),
      bot: splitItems(t('changelog.e2bot')),
      panel: splitItems(t('changelog.e2panel')),
    },
  ];

  return (
    <div className="min-h-dvh bg-[var(--lp-bg)] text-[var(--lp-text)]">
      <header className="border-b border-[var(--lp-border)]">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5">
          <BrandLockup href="/" />
          <Link href="/" className="text-sm text-[var(--lp-muted)] hover:text-[var(--lp-text)]">
            {t('changelog.back')}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10 md:py-14">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--lp-accent)] uppercase">{t('changelog.kicker')}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{t('changelog.title')}</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--lp-muted)]">{t('changelog.intro')}</p>

        <div className="mt-10 space-y-8">
          {entries.map((entry) => (
            <article key={entry.date} className="border-t border-[var(--lp-border)] pt-8">
              <p className="text-[12px] font-medium text-[var(--lp-muted-soft)]">{entry.date}</p>
              <h2 className="mt-1 text-xl font-semibold text-[var(--lp-text)]">{entry.title}</h2>
              <ChangeGroup title={t('changelog.bot')} items={entry.bot} />
              <ChangeGroup title={t('changelog.panel')} items={entry.panel} />
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

export function ChangelogContent() {
  return (
    <BrowserI18n>
      <ChangelogInner />
    </BrowserI18n>
  );
}
