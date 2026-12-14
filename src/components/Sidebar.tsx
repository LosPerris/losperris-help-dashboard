'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { BrandLockup, BrandMark } from './Brand';
import { Icons } from './Icons';
import { SearchableDropdown } from './Dropdown';
import { FadeImg } from './FadeImg';
import { useT } from './I18nProvider';

type GuildOpt = { id: string; name: string; iconUrl: string | null };
type NavItem = {
  href: string;
  labelKey: string;
  icon: keyof typeof Icons;
  ownerOnly?: boolean;
  absolute?: boolean;
  /** Abre en pestaña/ventana nueva (p. ej. changelog público). */
  newWindow?: boolean;
};

type NavSection = { id: string; titleKey: string; items: NavItem[] };

/** Categorías del panel: overview → acción → módulos. */
const SECTIONS: NavSection[] = [
  {
    id: 'servidor',
    titleKey: 'nav.server',
    items: [
      { href: '', labelKey: 'nav.home', icon: 'home' },
      { href: '/general', labelKey: 'nav.settings', icon: 'settings' },
      { href: '/ops', labelKey: 'nav.audit', icon: 'list' },
      { href: '/changelog', labelKey: 'nav.changelog', icon: 'clipboard', absolute: true, newWindow: true },
    ],
  },
  {
    id: 'mensajes',
    titleKey: 'nav.messages',
    items: [
      { href: '/custom', labelKey: 'nav.embeds', icon: 'spark' },
      { href: '/templates', labelKey: 'nav.templates', icon: 'template' },
    ],
  },
  {
    id: 'moderacion',
    titleKey: 'nav.moderation',
    items: [
      { href: '/moderation', labelKey: 'nav.sanctions', icon: 'badge' },
      { href: '/warn', labelKey: 'nav.warns', icon: 'alert' },
      { href: '/antispam', labelKey: 'nav.antispam', icon: 'ban' },
      { href: '/raid', labelKey: 'nav.raid', icon: 'lock' },
      { href: '/logs', labelKey: 'nav.logs', icon: 'clipboard' },
      { href: '/appeals', labelKey: 'nav.appeals', icon: 'chat' },
      { href: '/applications', labelKey: 'nav.applications', icon: 'users' },
    ],
  },
  {
    id: 'soporte',
    titleKey: 'nav.support',
    items: [
      { href: '/tickets', labelKey: 'nav.tickets', icon: 'ticket' },
      { href: '/transcripts', labelKey: 'nav.transcripts', icon: 'folder' },
      { href: '/verification', labelKey: 'nav.verification', icon: 'lock' },
    ],
  },
  {
    id: 'comunidad',
    titleKey: 'nav.community',
    items: [
      { href: '/autorole', labelKey: 'nav.autorole', icon: 'users' },
      { href: '/selfroles', labelKey: 'nav.selfroles', icon: 'badge' },
      { href: '/suggestions', labelKey: 'nav.suggestions', icon: 'list' },
      { href: '/welcome', labelKey: 'nav.welcome', icon: 'spark' },
      { href: '/confessions', labelKey: 'nav.confessions', icon: 'chat' },
      { href: '/tempvoice', labelKey: 'nav.tempvoice', icon: 'mic' },
      { href: '/tts', labelKey: 'nav.tts', icon: 'volume' },
    ],
  },
  {
    id: 'owner',
    titleKey: 'nav.owner',
    items: [{ href: '/invites', labelKey: 'nav.invite', icon: 'link', ownerOnly: true }],
  },
];

function itemHref(base: string, item: NavItem) {
  return item.absolute ? item.href : `${base}${item.href}`;
}

function sectionHasActive(section: NavSection, pathname: string, base: string) {
  return section.items.some((item) => {
    const href = itemHref(base, item);
    if (item.absolute) return pathname === href || pathname.startsWith(`${href}/`);
    return item.href === '' ? pathname === base : pathname.startsWith(href);
  });
}

function GuildPicker({
  guildId,
  guildName,
  guildIcon,
  guilds,
  iconOnly = false,
}: {
  guildId: string;
  guildName?: string;
  guildIcon?: string | null;
  guilds: GuildOpt[];
  iconOnly?: boolean;
}) {
  const router = useRouter();
  const t = useT();

  const leading = guildIcon ? (
    <FadeImg src={guildIcon} alt="" className="h-8 w-8 rounded-lg object-cover ring-2 ring-[var(--lp-border-strong)]" />
  ) : (
    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--lp-raised)] text-xs font-bold text-white">
      {(guildName || '?').slice(0, 1)}
    </div>
  );

  return (
    <SearchableDropdown
      bare
      value={guildId}
      display={guildName || t('common.server')}
      displaySecondary={iconOnly ? undefined : t('common.changeServer')}
      iconOnly={iconOnly}
      leading={leading}
      placeholder={t('common.server')}
      searchPlaceholder={t('common.search')}
      triggerClassName={
        iconOnly
          ? 'flex w-full items-center justify-center rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-sunken)] p-1.5 transition hover:border-[var(--lp-border-strong)]'
          : 'flex w-full items-center gap-2.5 rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-sunken)] px-2.5 py-2 text-left transition hover:border-[var(--lp-border-strong)] hover:bg-[var(--lp-surface)]'
      }
      onChange={(id) => {
        if (id !== guildId) router.push(`/dashboard/${id}`);
      }}
      options={guilds.map((g) => ({
        id: g.id,
        primary: g.name,
        icon: g.iconUrl ? (
          <FadeImg src={g.iconUrl} alt="" className="h-7 w-7 rounded-md object-cover" />
        ) : (
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--lp-raised)] text-[11px] font-bold text-white">
            {g.name.slice(0, 1)}
          </div>
        ),
      }))}
    />
  );
}

export function Sidebar({
  guildId,
  guildName,
  guildIcon,
  guilds = [],
  query,
  onQuery,
  isOwner = false,
  collapsed = false,
  pendingHref = null,
  onNavigate,
}: {
  guildId: string;
  guildName?: string;
  guildIcon?: string | null;
  guilds?: GuildOpt[];
  query?: string;
  onQuery?: (v: string) => void;
  isOwner?: boolean;
  collapsed?: boolean;
  pendingHref?: string | null;
  onNavigate?: (href: string) => void;
}) {
  const pathname = usePathname();
  const t = useT();
  const base = `/dashboard/${guildId}`;
  const q = (query || '').toLowerCase().trim();
  const sections = useMemo(
    () =>
      SECTIONS.map((section) => ({
        ...section,
        title: t(section.titleKey),
        items: section.items
          .filter((item) => !item.ownerOnly || isOwner)
          .map((item) => ({ ...item, label: t(item.labelKey) })),
      })).filter((section) => section.items.length > 0),
    [isOwner, t],
  );

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SECTIONS.map((s) => [s.id, true])),
  );

  useEffect(() => {
    setOpenSections((prev) => {
      const next = { ...prev };
      for (const section of sections) {
        if (sectionHasActive(section, pathname, base)) next[section.id] = true;
      }
      return next;
    });
  }, [pathname, base, sections]);

  useEffect(() => {
    if (q) setOpenSections(Object.fromEntries(sections.map((s) => [s.id, true])));
  }, [q, sections]);

  function toggleSection(id: string) {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <aside
      className={`flex h-full shrink-0 flex-col bg-[var(--lp-bg-sidebar)] shadow-[1px_0_0_rgba(255,255,255,0.03),8px_0_28px_-14px_rgba(0,0,0,0.9)] text-[var(--lp-text)] transition-[width] duration-200 ${
        collapsed ? 'w-[72px]' : 'w-[260px]'
      }`}
    >
      <div className={`shrink-0 space-y-3 ${collapsed ? 'p-2' : 'p-3.5'}`}>
        <div className={`pt-1 ${collapsed ? 'flex justify-center' : 'px-0.5'}`}>
          {collapsed ? (
            <Link href="/dashboard" prefetch={false} aria-label="LosPerris Help" className="inline-flex">
              <BrandMark size={28} />
            </Link>
          ) : (
            <BrandLockup href="/dashboard" />
          )}
        </div>

        <GuildPicker
          guildId={guildId}
          guildName={guildName}
          guildIcon={guildIcon}
          guilds={guilds}
          iconOnly={collapsed}
        />

        {!collapsed && (
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--lp-muted)]">
              <Icons.search size={14} />
            </span>
            <input
              data-lp-module-search
              className="w-full rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-sunken)] py-2 pr-14 pl-8 text-[13px] text-white outline-none placeholder:text-[var(--lp-muted-soft)] focus:border-[var(--lp-accent)]/45"
              placeholder={t('common.search')}
              value={query || ''}
              onChange={(e) => onQuery?.(e.target.value)}
            />
            <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded-md border border-[var(--lp-border)] bg-[var(--lp-surface)] px-1.5 py-0.5 text-[10px] text-[var(--lp-muted)]">
              ⌘K
            </kbd>
          </div>
        )}
      </div>

      <nav className="lp-scroll min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2.5 pb-2">
        {sections.map((section) => {
          const items = section.items.filter((i) => !q || i.label.toLowerCase().includes(q));
          if (!items.length) return null;
          const isOpen = collapsed || openSections[section.id] !== false;
          return (
            <div key={section.id} className="pt-3">
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className="mb-1 flex w-full items-center justify-between px-2.5 py-1 text-left"
                >
                  <span className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.12em] text-[var(--lp-muted)] uppercase">
                    <span className="h-px w-2.5 bg-[var(--lp-accent)]/50" />
                    {section.title}
                  </span>
                  <span
                    className={`text-[var(--lp-muted)] transition-transform duration-200 ${isOpen ? 'rotate-0' : '-rotate-90'}`}
                  >
                    <Icons.chevronDown size={13} />
                  </span>
                </button>
              )}

              <div
                className={`grid transition-[grid-template-rows] duration-200 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
              >
                <div className="overflow-hidden">
                  <div className="space-y-0.5 pb-1">
                    {items.map((item) => {
                      const href = itemHref(base, item);
                      const current = pendingHref ?? pathname;
                      const active = item.newWindow
                        ? false
                        : item.absolute
                          ? current === href || current.startsWith(`${href}/`)
                          : item.href === ''
                            ? current === base
                            : current.startsWith(href);
                      const IconCmp = Icons[item.icon];
                      const className = `flex items-center gap-2.5 rounded-[var(--lp-radius)] py-2 text-[13px] transition ${
                        collapsed ? 'justify-center px-2' : 'px-2.5'
                      } ${
                        active
                          ? 'bg-[var(--lp-nav-active)] font-medium text-white'
                          : 'text-[var(--lp-muted)] hover:bg-white/[0.06] hover:text-white'
                      }`;
                      const body = (
                        <>
                          <span
                            className={`flex h-4 w-4 items-center justify-center ${
                              active ? 'text-[var(--lp-accent)]' : 'text-[var(--lp-muted-soft)]'
                            }`}
                          >
                            <IconCmp size={16} />
                          </span>
                          <span className={`flex-1 truncate ${collapsed ? 'sr-only' : ''}`}>{item.label}</span>
                          {item.newWindow && !collapsed ? (
                            <span className="text-[var(--lp-muted-soft)]">
                              <Icons.external size={12} />
                            </span>
                          ) : null}
                        </>
                      );
                      if (item.newWindow) {
                        return (
                          <a
                            key={item.href || 'home'}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={className}
                            title={item.label}
                          >
                            {body}
                          </a>
                        );
                      }
                      return (
                        <Link
                          key={item.href || 'home'}
                          href={href}
                          onClick={() => onNavigate?.(href)}
                          className={className}
                          title={item.label}
                        >
                          {body}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-[var(--lp-border)] px-3 py-3.5">
        <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : ''}`}>
          <BrandMark size={18} />
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[11px] font-medium text-[var(--lp-text)]">
                LosPerris <span className="text-[var(--lp-accent)]">Help</span>
              </div>
              <div className="mt-0.5 text-[10px] text-[var(--lp-muted)]">Panel · {new Date().getFullYear()}</div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
