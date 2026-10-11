'use client';

import Link from 'next/link';
import { BrandLockup } from './Brand';
import { UserMenu } from './UserMenu';

type Props = {
  username?: string;
  avatarUrl?: string | null;
  showMarketingLinks?: boolean;
};

export function TopNav({ username, avatarUrl, showMarketingLinks = true }: Props) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--lp-border)] bg-[color-mix(in_srgb,var(--lp-bg)_88%,transparent)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex items-center gap-8">
          <BrandLockup />
          {showMarketingLinks && (
            <nav className="hidden items-center gap-5 text-sm text-[var(--lp-muted)] md:flex">
              <a href="https://www.losperris.dev/" className="hover:text-white" target="_blank" rel="noreferrer">
                Inicio
              </a>
              <a href="https://www.losperris.dev/" className="hover:text-white" target="_blank" rel="noreferrer">
                APIs
              </a>
              <Link href="/dashboard" prefetch={false} className="text-white">
                Dashboard
              </Link>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-3">
          {username ? (
            <UserMenu username={username} avatarUrl={avatarUrl} />
          ) : (
            <a href="/api/auth/login" className="lp-btn-primary">
              Entrar con Discord
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
