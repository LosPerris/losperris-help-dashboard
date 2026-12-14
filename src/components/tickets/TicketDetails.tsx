'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Modal } from '@/components/Modal';
import { FadeImg } from '@/components/FadeImg';
import { cachedFetchJson } from '@/lib/clientCache';
import type { TicketPerson, TicketSummary } from '@/lib/tickets';
import { useLocale, useT } from '@/components/I18nProvider';

const PEOPLE_TTL = 5 * 60_000;

const STATUS_CLASS: Record<TicketSummary['status'], { className: string; dot: string }> = {
  open: {
    className: 'text-amber-300',
    dot: 'bg-amber-300 animate-pulse',
  },
  claimed: {
    className: 'text-emerald-300',
    dot: 'bg-emerald-300',
  },
  paused: {
    className: 'text-violet-300',
    dot: 'bg-violet-300',
  },
  closed: {
    className: 'text-red-300',
    dot: 'bg-red-300',
  },
};

export function TicketStatusBadge({ status }: { status: TicketSummary['status'] }) {
  const t = useT();
  const s = STATUS_CLASS[status];
  const label =
    status === 'open'
      ? t('tickets.statusWaiting')
      : status === 'claimed'
        ? t('tickets.statusClaimed')
        : status === 'paused'
          ? t('tickets.statusPaused')
          : t('tickets.statusClosed');
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium ${s.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full motion-reduce:animate-none ${s.dot}`} />
      {label}
    </span>
  );
}

export function formatWhen(ms: number | null, locale = 'es-ES') {
  if (!ms) return '—';
  const d = new Date(ms);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
}

function formatDuration(
  from: number | null,
  to: number | null,
  t: (key: string, vars?: Record<string, string | number>) => string
) {
  if (!from || !to || to < from) return null;
  const min = Math.round((to - from) / 60000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h} h ${min % 60} min`;
  return t('tickets.days', { n: Math.floor(h / 24) });
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_minmax(0,1fr)] items-start gap-3 py-2.5">
      <dt className="text-[11px] font-semibold tracking-[0.12em] text-[var(--lp-muted)] uppercase">{label}</dt>
      <dd className="min-w-0 text-sm text-white">{children}</dd>
    </div>
  );
}

function Person({
  id,
  people,
  loadingLabel,
  leftLabel,
}: {
  id: string | null;
  people: Record<string, TicketPerson> | null;
  loadingLabel: string;
  leftLabel: string;
}) {
  if (!id) return <span className="text-[var(--lp-muted)]">—</span>;
  const p = people?.[id];
  return (
    <span className="flex min-w-0 items-center gap-2">
      {p?.avatar ? (
        <FadeImg src={p.avatar} alt="" className="h-5 w-5 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="h-5 w-5 shrink-0 rounded-full bg-[var(--lp-raised)]" />
      )}
      <span className="truncate">{p ? p.name : people ? leftLabel : loadingLabel}</span>
      <span className="shrink-0 font-mono text-[11px] text-[var(--lp-muted)]">{id}</span>
    </span>
  );
}

export function TicketDetailsModal({
  guildId,
  ticket,
  channelLabel,
  busy,
  onClose,
  onForceClose,
}: {
  guildId: string;
  ticket: TicketSummary | null;
  channelLabel: string;
  busy: boolean;
  onClose: () => void;
  onForceClose: (t: TicketSummary) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const dateLocale = locale === 'en' ? 'en-US' : 'es-ES';
  const [people, setPeople] = useState<Record<string, TicketPerson> | null>(null);

  const ids = ticket
    ? [...new Set([ticket.ownerId, ticket.claimedById, ticket.closedById].filter((x): x is string => Boolean(x)))]
        .sort()
        .join(',')
    : '';

  useEffect(() => {
    if (!ids) return;
    let cancelled = false;
    setPeople(null);
    cachedFetchJson<{ people?: Record<string, TicketPerson> }>(
      `/api/guilds/${guildId}/tickets?people=${ids}`,
      PEOPLE_TTL
    )
      .then((d) => !cancelled && setPeople(d.people || {}))
      .catch(() => !cancelled && setPeople({}));
    return () => {
      cancelled = true;
    };
  }, [guildId, ids]);

  const isOpen = ticket ? ticket.status !== 'closed' : false;
  const duration = ticket
    ? formatDuration(ticket.openTime, ticket.closeTime ?? (isOpen ? Date.now() : null), t)
    : null;

  return (
    <Modal
      open={ticket != null}
      onClose={onClose}
      title={`#${channelLabel}`}
      description={ticket?.subject || t('tickets.noSubject')}
      footer={
        ticket && (
          <>
            {isOpen && (
              <a
                href={`https://discord.com/channels/${guildId}/${ticket.channelId}`}
                target="_blank"
                rel="noreferrer"
                className="lp-btn-ghost mr-auto"
              >
                {t('tickets.openInDiscord')}
              </a>
            )}
            {isOpen && (
              <button
                type="button"
                onClick={() => onForceClose(ticket)}
                disabled={busy}
                className="lp-btn-ghost lp-btn-danger"
              >
                {t('tickets.closeTicket')}
              </button>
            )}
            <button type="button" onClick={onClose} className="lp-btn-primary">
              {t('tickets.done')}
            </button>
          </>
        )
      }
    >
      {ticket && (
        <dl className="divide-y divide-white/[0.06]">
          <Row label={t('tickets.rowSubject')}>
            {ticket.subject || <span className="text-[var(--lp-muted)]">{t('tickets.noSubject')}</span>}
          </Row>
          <Row label={t('tickets.rowStatus')}>
            <TicketStatusBadge status={ticket.status} />
          </Row>
          <Row label={t('tickets.rowOpenedBy')}>
            <Person
              id={ticket.ownerId}
              people={people}
              loadingLabel={t('common.loading')}
              leftLabel={t('tickets.userLeft')}
            />
          </Row>
          <Row label={t('tickets.rowClaimedBy')}>
            {ticket.claimedById ? (
              <Person
                id={ticket.claimedById}
                people={people}
                loadingLabel={t('common.loading')}
                leftLabel={t('tickets.userLeft')}
              />
            ) : (
              <span className="text-[var(--lp-muted)]">{t('tickets.unclaimed')}</span>
            )}
          </Row>
          <Row label={t('tickets.rowOpenedAt')}>{formatWhen(ticket.openTime, dateLocale)}</Row>
          {ticket.status === 'closed' ? (
            <>
              <Row label={t('tickets.rowClosedAt')}>{formatWhen(ticket.closeTime, dateLocale)}</Row>
              <Row label={t('tickets.rowClosedBy')}>
                <span className="flex flex-col gap-1">
                  <Person
                    id={ticket.closedById}
                    people={people}
                    loadingLabel={t('common.loading')}
                    leftLabel={t('tickets.userLeft')}
                  />
                  <span className="text-[11px] text-[var(--lp-muted)]">
                    {ticket.closedByOwner ? t('tickets.closedByOwner') : t('tickets.closedByStaff')}
                  </span>
                </span>
              </Row>
              <Row label={t('tickets.rowReason')}>
                {ticket.closeReason || <span className="text-[var(--lp-muted)]">—</span>}
              </Row>
              <Row label={t('tickets.rowRating')}>
                {ticket.rating ? (
                  <span className="text-amber-300" aria-label={t('tickets.ratingAria', { n: ticket.rating })}>
                    {'★'.repeat(ticket.rating)}
                    <span className="text-white/20">{'★'.repeat(Math.max(0, 5 - ticket.rating))}</span>
                  </span>
                ) : (
                  <span className="text-[var(--lp-muted)]">{t('tickets.unrated')}</span>
                )}
              </Row>
              <Row label={t('tickets.rowTranscript')}>
                {ticket.transcriptUrl ? (
                  <a
                    href={ticket.transcriptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[var(--lp-accent)] hover:underline"
                  >
                    {t('tickets.viewTranscript')}
                  </a>
                ) : (
                  <span className="text-[var(--lp-muted)]">{t('tickets.unavailable')}</span>
                )}
              </Row>
            </>
          ) : null}
          {duration && (
            <Row label={isOpen ? t('tickets.rowOpenFor') : t('tickets.rowDuration')}>{duration}</Row>
          )}
        </dl>
      )}
    </Modal>
  );
}
