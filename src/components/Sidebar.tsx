'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { BrandLockup, BrandMark } from './Brand';
import { Icons } from './Icons';
import { SearchableDropdown } from './Dropdown';
import { FadeImg } from './FadeImg';

type GuildOpt = { id: string; name: string; iconUrl: string | null };
type NavItem = { href: string; label: string; icon: keyof typeof Icons; ownerOnly?: boolean };

/** Categorías del panel: overview → acción → módulos. */
const SECTIONS: { id: string; title: string; items: NavItem[] }[] = [
  {
    id: 'servidor',
    title: 'Servidor',
    items: [
      { href: '', label: 'Inicio', icon: 'home' },
      { href: '/general', label: 'Ajustes', icon: 'settings' },
      { href: '/ops', label: 'Auditoría', icon: 'list' },
    ],
  },
  {
    id: 'mensajes',
    title: 'Mensajes',
    items: [
      { href: '/custom', label: 'Embeds y textos', icon: 'spark' },
      { href: '/templates', label: 'Plantillas', icon: 'template' },
    ],
  },
  {
    id: 'moderacion',
    title: 'Moderación',
    items: [
      { href: '/moderation', label: 'Sanciones', icon: 'badge' },
      { href: '/warn', label: 'Advertencias', icon: 'alert' },
      { href: '/antispam', label: 'Anti-spam', icon: 'ban' },
      { href: '/logs', label: 'Logs', icon: 'clipboard' },
    ],
  },
  {
    id: 'soporte',
    title: 'Soporte',
    items: [
      { href: '/tickets', label: 'Tickets', icon: 'ticket' },
      { href: '/transcripts', label: 'Transcripts', icon: 'folder' },
      { href: '/verification', label: 'Verificación', icon: 'lock' },
    ],
  },
  {
    id: 'comunidad',
    title: 'Comunidad',
    items: [
      { href: '/autorole', label: 'Autorol', icon: 'users' },
      { href: '/confessions', label: 'Confesiones', icon: 'chat' },
      { href: '/tempvoice', label: 'Temp voice', icon: 'mic' },
      { href: '/tts', label: 'TTS', icon: 'volume' },
    ],
  },
  {
    id: 'owner',
    title: 'Owner',
    items: [{ href: '/invites', label: 'Invitar bot', icon: 'link', ownerOnly: true }],
  },
];

function sectionHasActive(section: (typeof SECTIONS)[number], pathname: string, base: string) {
  return section.items.some((item) => {
    const href = `${base}${item.href}`;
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
      display={guildName || 'Servidor'}
      displaySecondary={iconOnly ? undefined : 'Cambiar servidor'}
      iconOnly={iconOnly}
      leading={leading}
      placeholder="Servidor"
      searchPlaceholder="Buscar servidor…"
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
  const base = `/dashboard/${guildId}`;
  const q = (query || '').toLowerCase().trim();
  const sections = useMemo(
    () =>
      SECTIONS.map((section) => ({
        ...section,
        items: section.items.filter((item) => !item.ownerOnly || isOwner),
      })).filter((section) => section.items.length > 0),
    [isOwner]
  );

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(sections.map((s) => [s.id, true]))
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
            className="w-full rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-sunken)] py-2 pr-14 pl-8 text-[13px] text-white outline-none placeholder:text-[var(--lp-muted-soft)] focus:border-[var(--lp-accent)]/45"
            placeholder="Buscar…"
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
                      const href = `${base}${item.href}`;
                      const current = pendingHref ?? pathname;
                      const active = item.href === '' ? current === base : current.startsWith(href);
                      const IconCmp = Icons[item.icon];
                      return (
                        <Link
                          key={item.href || 'home'}
                          href={href}
                          onClick={() => onNavigate?.(href)}
                          className={`flex items-center gap-2.5 rounded-[var(--lp-radius)] py-2 text-[13px] transition ${
                            collapsed ? 'justify-center px-2' : 'px-2.5'
                          } ${
                            active
                              ? 'bg-[var(--lp-nav-active)] font-medium text-white'
                              : 'text-[var(--lp-muted)] hover:bg-white/[0.06] hover:text-white'
                          }`}
                          title={item.label}
                        >
                          <span
                            className={`flex h-4 w-4 items-center justify-center ${
                              active ? 'text-[var(--lp-accent)]' : 'text-[var(--lp-muted-soft)]'
                            }`}
                          >
                            <IconCmp size={16} />
                          </span>
                          <span className={`flex-1 truncate ${collapsed ? 'sr-only' : ''}`}>{item.label}</span>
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
