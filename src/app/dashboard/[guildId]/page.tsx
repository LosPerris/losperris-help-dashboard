'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useChannels, useGuildSettings, useRoles } from '@/hooks/useGuildSettings';
import { SectionLoader } from '@/components/PageLoader';
import { Icons } from '@/components/Icons';
import { FadeImg } from '@/components/FadeImg';
import { useCurrentGuild, useGuildLoading } from '@/components/GuildContext';
import { useT } from '@/components/I18nProvider';

const MODULE_DEFS: {
  labelKey: string;
  hintKey: string;
  path: string;
  icon: keyof typeof Icons;
}[] = [
  { labelKey: 'nav.tickets', path: 'tickets', icon: 'ticket', hintKey: 'home.moduleHints.tickets' },
  { labelKey: 'nav.verification', path: 'verification', icon: 'lock', hintKey: 'home.moduleHints.verification' },
  { labelKey: 'nav.logs', path: 'logs', icon: 'clipboard', hintKey: 'home.moduleHints.logs' },
  { labelKey: 'nav.antispam', path: 'antispam', icon: 'ban', hintKey: 'home.moduleHints.antispam' },
  { labelKey: 'nav.tts', path: 'tts', icon: 'volume', hintKey: 'home.moduleHints.tts' },
  { labelKey: 'nav.tempvoice', path: 'tempvoice', icon: 'mic', hintKey: 'home.moduleHints.tempvoice' },
];

const SHORTCUT_DEFS: { labelKey: string; path: string; icon: keyof typeof Icons }[] = [
  { labelKey: 'home.shortcuts.settings', path: 'general', icon: 'settings' },
  { labelKey: 'home.shortcuts.warn', path: 'warn', icon: 'badge' },
  { labelKey: 'home.shortcuts.moderation', path: 'moderation', icon: 'ban' },
  { labelKey: 'home.shortcuts.custom', path: 'custom', icon: 'spark' },
];

export default function GuildOverviewPage() {
  const { guildId } = useParams() as { guildId: string };
  const current = useCurrentGuild();
  const guildLoading = useGuildLoading();
  const { settings, loading, error } = useGuildSettings(guildId);
  const channels = useChannels(guildId);
  const roles = useRoles(guildId);
  const t = useT();
  const guildName = current?.name || t('common.server');
  const guildIcon = current?.iconUrl || null;

  if (loading || guildLoading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  const lang = String(settings.guild_language || 'es').toUpperCase();
  const warnsPublic = Boolean(settings.warn_public);
  const autoBan = Boolean(settings.warn_auto_ban);
  const autoBanAt = Number(settings.warn_auto_ban_threshold ?? 3);
  const antispamOn = Boolean(settings.antispam_enabled);
  const hasVerification = Boolean(settings.verification_channel && settings.verification_role);

  const stats: { label: string; value: string; hint: string; icon: keyof typeof Icons }[] = [
    {
      label: t('home.channels'),
      value: String(channels.length),
      hint: t('home.channelsHint'),
      icon: 'hash',
    },
    {
      label: t('home.roles'),
      value: String(roles.length),
      hint: t('home.rolesHint'),
      icon: 'users',
    },
    {
      label: t('home.antispam'),
      value: antispamOn ? t('home.antispamOn') : t('home.antispamOff'),
      hint: antispamOn ? t('home.antispamHintOn') : t('home.antispamHintOff'),
      icon: 'zap',
    },
    {
      label: t('home.verification'),
      value: hasVerification ? t('home.verificationReady') : t('home.verificationPending'),
      hint: hasVerification ? t('home.verificationHintOn') : t('home.verificationHintOff'),
      icon: 'lock',
    },
  ];

  const keyRows = [
    {
      label: t('home.warnsPublicRow'),
      value: warnsPublic ? t('home.yes') : t('home.no'),
      href: 'warn',
    },
    {
      label: t('home.autoBanRow'),
      value: autoBan ? t('home.autoBanAt', { n: autoBanAt }) : t('home.disabled'),
      href: 'warn',
    },
    {
      label: t('home.antispam'),
      value: antispamOn ? t('home.antispamOn') : t('home.disabled'),
      href: 'antispam',
    },
    {
      label: t('home.language'),
      value: lang === 'ES' ? t('home.spanish') : t('home.english'),
      href: 'general',
    },
  ];

  // Superficie sólida, sin degradados ni brillos (solo borde y fondo del tema).
  const surface = 'rounded-2xl border border-[var(--lp-border)] bg-lp-card';

  return (
    <div className="mx-auto max-w-5xl space-y-6 md:space-y-8">
      <section className={`${surface} p-5 md:p-7`}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            {guildIcon ? (
              <FadeImg src={guildIcon} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover md:h-16 md:w-16" />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--lp-border)] text-xl font-semibold text-[var(--lp-muted)] md:h-16 md:w-16">
                {guildName.slice(0, 1)}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--lp-accent)] uppercase">
                {t('home.kicker')}
              </p>
              <h1 className="mt-0.5 truncate text-2xl font-semibold tracking-tight text-white md:text-[1.75rem]">
                {guildName}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[var(--lp-muted)]">
                <span>{t('home.lang', { lang })}</span>
                <span aria-hidden className="text-[var(--lp-border-strong)]">
                  ·
                </span>
                <span>{warnsPublic ? t('home.warnsPublic') : t('home.warnsPrivate')}</span>
                <span aria-hidden className="text-[var(--lp-border-strong)]">
                  ·
                </span>
                <span>{autoBan ? t('home.autoBanOn', { n: autoBanAt }) : t('home.autoBanOff')}</span>
              </p>
            </div>
          </div>

          <nav aria-label={t('home.shortcuts.settings')} className="flex flex-wrap gap-2 lg:justify-end">
            {SHORTCUT_DEFS.map((s) => {
              const IconCmp = Icons[s.icon];
              return (
                <Link
                  key={s.path}
                  href={`/dashboard/${guildId}/${s.path}`}
                  prefetch={false}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--lp-border)] px-3 py-2 text-sm text-zinc-300 transition hover:border-[var(--lp-accent)]/50 hover:text-white"
                >
                  <IconCmp size={15} className="text-[var(--lp-accent)]" />
                  {t(s.labelKey)}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      <section aria-label={t('home.keyConfig')} className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {stats.map((stat) => {
          const IconCmp = Icons[stat.icon];
          return (
            <div key={stat.label} className={`${surface} px-4 py-4`}>
              <div className="flex items-center gap-2 text-[13px] text-[var(--lp-muted)]">
                <IconCmp size={15} className="shrink-0 text-[var(--lp-accent)]" />
                {stat.label}
              </div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-white tabular-nums">{stat.value}</div>
              <div className="mt-1 text-[12px] leading-snug text-[var(--lp-muted)]">{stat.hint}</div>
            </div>
          );
        })}
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold text-white md:text-lg">{t('home.modules')}</h2>
          <p className="text-[13px] text-[var(--lp-muted)]">{t('home.modulesHint')}</p>
        </div>
        <div className="lp-stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODULE_DEFS.map((m) => {
            const IconCmp = Icons[m.icon];
            return (
              <Link
                key={m.path}
                href={`/dashboard/${guildId}/${m.path}`}
                prefetch={false}
                className={`group flex items-center gap-3.5 ${surface} px-4 py-4 transition hover:border-[var(--lp-accent)]/50`}
              >
                <IconCmp size={20} className="shrink-0 text-[var(--lp-accent)]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white">{t(m.labelKey)}</span>
                  <span className="mt-0.5 block text-[13px] text-[var(--lp-muted)]">{t(m.hintKey)}</span>
                </span>
                <Icons.arrowRight
                  size={16}
                  className="shrink-0 text-[var(--lp-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--lp-accent)]"
                />
              </Link>
            );
          })}
        </div>
      </section>

      <section className={`${surface} p-5 md:p-6`}>
        <h2 className="text-base font-semibold text-white md:text-lg">{t('home.keyConfig')}</h2>
        <p className="mt-1 text-[13px] text-[var(--lp-muted)]">{t('home.keyConfigHint')}</p>
        <ul className="mt-4 divide-y divide-[var(--lp-border)] border-t border-[var(--lp-border)]">
          {keyRows.map((row) => (
            <li key={row.label}>
              <Link
                href={`/dashboard/${guildId}/${row.href}`}
                prefetch={false}
                className="group flex items-center justify-between gap-3 py-3 text-sm transition"
              >
                <span className="text-[var(--lp-muted)]">{row.label}</span>
                <span className="flex items-center gap-2 font-medium text-white">
                  {row.value}
                  <Icons.arrowRight
                    size={14}
                    className="text-[var(--lp-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--lp-accent)]"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
