'use client';

import { MenuDropdown } from './Dropdown';
import { Icons } from './Icons';
import { FadeImg } from './FadeImg';

export function UserMenu({
  username,
  avatarUrl,
}: {
  username?: string | null;
  avatarUrl?: string | null;
}) {
  return (
    <MenuDropdown
      trigger={
        <>
          {avatarUrl ? (
            <FadeImg src={avatarUrl} alt="" className="h-7 w-7 rounded-full object-cover" />
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--lp-accent)] text-[11px] font-bold text-[var(--lp-accent-ink)]">
              {(username || '?').slice(0, 1).toUpperCase()}
            </div>
          )}
          <span className="hidden max-w-[110px] truncate text-xs font-medium text-[var(--lp-text)] sm:inline">
            {username || 'Usuario'}
          </span>
        </>
      }
      items={[
        {
          id: 'servers',
          label: 'Mis servidores',
          href: '/dashboard',
          icon: <Icons.home size={15} />,
        },
        {
          id: 'site',
          label: 'losperris.dev',
          href: 'https://www.losperris.dev/',
          external: true,
          icon: <Icons.external size={15} />,
        },
        {
          id: 'logout',
          label: 'Cerrar sesión',
          href: '/api/auth/logout',
          danger: true,
          icon: <Icons.lock size={15} />,
        },
      ]}
    />
  );
}
