'use client';

import { Suspense, useMemo } from 'react';
import { TopNav } from '@/components/TopNav';
import { BrandMark } from '@/components/Brand';
import { LoginError } from '@/components/LoginError';
import { BrowserI18n } from '@/components/BrowserI18n';
import { useT } from '@/components/I18nProvider';

function LandingInner() {
  const t = useT();
  const navItems = useMemo(() => t('landing.previewNav').split('|'), [t]);
  const cards = useMemo(
    () =>
      t('landing.previewCards')
        .split('||')
        .map((chunk) => {
          const [title, text] = chunk.split('|');
          return { title, text };
        }),
    [t],
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <TopNav showMarketingLinks={false} />
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 py-12 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:py-16">
        <section className="lp-enter">
          <BrandMark size={44} />
          <h1 className="mt-6 text-4xl leading-[1.05] font-semibold tracking-tight text-white md:text-5xl">
            {t('landing.titleLine1')}
            <br />
            <span className="text-[var(--lp-accent)]">{t('landing.titleLine2')}</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--lp-muted)] md:text-base">{t('landing.body')}</p>

          <Suspense fallback={null}>
            <LoginError />
          </Suspense>

          <a href="/api/auth/login" className="lp-btn-primary mt-7 px-6 py-3">
            {t('landing.login')}
          </a>
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-[var(--lp-muted)]">
            {t('landing.loginHint')}{' '}
            <a href="/legal" className="text-[var(--lp-accent)] underline underline-offset-2">
              {t('landing.legal')}
            </a>
            {' · '}
            <a
              href="/changelog"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--lp-accent)] underline underline-offset-2"
            >
              {t('landing.changelog')}
            </a>
            .
          </p>
        </section>

        <section
          aria-hidden
          className="lp-enter overflow-hidden lp-float rounded-[var(--lp-radius-lg)] [animation-delay:80ms]"
        >
          <div className="flex min-h-[420px]">
            <div className="hidden w-[196px] shrink-0 flex-col border-r border-[var(--lp-border)] bg-[var(--lp-bg-elevated)] p-3.5 sm:flex">
              <div className="px-1.5 pt-1 text-[13px] font-semibold text-white">
                LosPerris <span className="text-[var(--lp-accent)]">Help</span>
              </div>
              <div className="mt-3 rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-sunken)] px-2.5 py-2 text-xs text-[var(--lp-muted)]">
                {t('landing.yourServer')}
              </div>
              <div className="mt-4 space-y-0.5 text-[13px]">
                <div className="rounded-[var(--lp-radius)] bg-[var(--lp-nav-active)] px-2.5 py-2 font-medium text-[var(--lp-accent)]">
                  {t('landing.previewHome')}
                </div>
                {navItems.map((item) => (
                  <div key={item} className="px-2.5 py-2 text-[var(--lp-muted)]">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex h-12 items-center border-b border-[var(--lp-border)] px-4">
                <span className="mr-2 h-1.5 w-1.5 rounded-full bg-[var(--lp-accent)]" />
                <span className="text-sm font-medium text-white">{t('landing.previewHome')}</span>
              </div>
              <div className="space-y-2.5 p-4">
                {cards.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-bg-elevated)] px-3.5 py-3"
                  >
                    <div className="flex items-center gap-2 text-sm font-medium text-white">
                      <span className="h-px w-2.5 bg-[var(--lp-accent)]" />
                      {item.title}
                    </div>
                    <p className="mt-1 pl-[18px] text-xs leading-relaxed text-[var(--lp-muted)]">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export function LandingHome() {
  return (
    <BrowserI18n>
      <LandingInner />
    </BrowserI18n>
  );
}
