'use client';

import Link from 'next/link';
import { BrandLockup } from '@/components/Brand';
import { BrowserI18n } from '@/components/BrowserI18n';
import { useT } from '@/components/I18nProvider';

function LegalInner() {
  const t = useT();
  return (
    <div className="min-h-dvh bg-[var(--lp-bg)] text-[var(--lp-text)]">
      <header className="border-b border-[var(--lp-border)]">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5">
          <BrandLockup href="/" />
          <Link href="/" className="text-sm text-[var(--lp-muted)] hover:text-[var(--lp-text)]">
            {t('legal.back')}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10 md:py-14">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--lp-accent)] uppercase">{t('legal.kicker')}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{t('legal.title')}</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--lp-muted)]">
          {t('legal.intro', { date: t('legal.updated') })}
        </p>

        <article id="privacidad" className="mt-10 space-y-4 border-t border-[var(--lp-border)] pt-8">
          <h2 className="text-xl font-semibold">{t('legal.privacy')}</h2>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">{t('legal.privacy1')}</p>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">{t('legal.privacy2')}</p>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">{t('legal.privacy3')}</p>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">
            {t('legal.privacy4')}{' '}
            <a href="https://www.losperris.dev/" className="text-[var(--lp-accent)] underline underline-offset-2">
              losperris.dev
            </a>
            .
          </p>
        </article>

        <article id="terminos" className="mt-10 scroll-mt-8 space-y-4 border-t border-[var(--lp-border)] pt-8">
          <h2 className="text-xl font-semibold">{t('legal.terms')}</h2>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">{t('legal.terms1')}</p>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">{t('legal.terms2')}</p>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">{t('legal.terms3')}</p>
        </article>
      </main>
    </div>
  );
}

export function LegalContent() {
  return (
    <BrowserI18n>
      <LegalInner />
    </BrowserI18n>
  );
}
