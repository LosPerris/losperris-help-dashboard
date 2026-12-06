'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Modal } from '@/components/Modal';
import { FadeImg } from '@/components/FadeImg';
import { cachedFetchJson } from '@/lib/clientCache';
import type { TicketPerson, TicketSummary } from '@/lib/tickets';

const PEOPLE_TTL = 5 * 60_000;

const STATUS: Record<TicketSummary['status'], { label: string; className: string; dot: string }> = {
  open: {
    label: 'Esperando staff',
    className: 'text-amber-300',
    dot: 'bg-amber-300 animate-pulse',
  },
  claimed: {
    label: 'En atención',
    className: 'text-emerald-300',
    dot: 'bg-emerald-300',
  },
  paused: {
    label: 'Pausado',
    className: 'text-violet-300',
    dot: 'bg-violet-300',
  },
  closed: {
    label: 'Cerrado',
    className: 'text-red-300',
    dot: 'bg-red-300',
  },
};

export function TicketStatusBadge({ status }: { status: TicketSummary['status'] }) {
  const s = STATUS[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium ${s.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full motion-reduce:animate-none ${s.dot}`} />
      {s.label}
    </span>
  );
}

export function formatWhen(ms: number | null) {
  if (!ms) return '—';
  const d = new Date(ms);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
}

function formatDuration(from: number | null, to: number | null) {
  if (!from || !to || to < from) return null;
  const min = Math.round((to - from) / 60000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h} h ${min % 60} min`;
  return `${Math.floor(h / 24)} días`;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_minmax(0,1fr)] items-start gap-3 py-2.5">
      <dt className="text-[11px] font-semibold tracking-[0.12em] text-[var(--lp-muted)] uppercase">{label}</dt>
      <dd className="min-w-0 text-sm text-white">{children}</dd>
    </div>
  );
}

function Person({ id, people }: { id: string | null; people: Record<string, TicketPerson> | null }) {
  if (!id) return <span className="text-[var(--lp-muted)]">—</span>;
  const p = people?.[id];
  return (
    <span className="flex min-w-0 items-center gap-2">
      {p?.avatar ? (
        <FadeImg src={p.avatar} alt="" className="h-5 w-5 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="h-5 w-5 shrink-0 rounded-full bg-[var(--lp-raised)]" />
      )}
      <span className="truncate">{p ? p.name : people ? 'Usuario fuera del servidor' : 'Cargando…'}</span>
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
  const duration = ticket ? formatDuration(ticket.openTime, ticket.closeTime ?? (isOpen ? Date.now() : null)) : null;

  return (
    <Modal
      open={ticket != null}
      onClose={onClose}
      title={`#${channelLabel}`}
      description={ticket?.subject || 'Sin asunto'}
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
                Abrir en Discord
              </a>
            )}
            {isOpen && (
              <button
                type="button"
                onClick={() => onForceClose(ticket)}
                disabled={busy}
                className="lp-btn-ghost lp-btn-danger"
              >
                Cerrar ticket
              </button>
            )}
            <button type="button" onClick={onClose} className="lp-btn-primary">
              Listo
            </button>
          </>
        )
      }
    >
      {ticket && (
        <dl className="divide-y divide-white/[0.06]">
          <Row label="Estado">
            <TicketStatusBadge status={ticket.status} />
          </Row>
          <Row label="Abierto por">
            <Person id={ticket.ownerId} people={people} />
          </Row>
          <Row label="Atendido por">
            {ticket.claimedById ? (
              <Person id={ticket.claimedById} people={people} />
            ) : (
              <span className="text-[var(--lp-muted)]">Nadie lo ha reclamado</span>
            )}
          </Row>
          <Row label="Apertura">{formatWhen(ticket.openTime)}</Row>
          {ticket.status === 'closed' ? (
            <>
              <Row label="Cierre">{formatWhen(ticket.closeTime)}</Row>
              <Row label="Cerrado por">
                <span className="flex flex-col gap-1">
                  <Person id={ticket.closedById} people={people} />
                  <span className="text-[11px] text-[var(--lp-muted)]">
                    {ticket.closedByOwner ? 'El propio usuario' : 'Staff'}
                  </span>
                </span>
              </Row>
              <Row label="Motivo">{ticket.closeReason || <span className="text-[var(--lp-muted)]">—</span>}</Row>
              <Row label="Valoración">
                {ticket.rating ? (
                  <span className="text-amber-300" aria-label={`${ticket.rating} de 5`}>
                    {'★'.repeat(ticket.rating)}
                    <span className="text-white/20">{'★'.repeat(Math.max(0, 5 - ticket.rating))}</span>
                  </span>
                ) : (
                  <span className="text-[var(--lp-muted)]">Sin valorar</span>
                )}
              </Row>
              <Row label="Transcript">
                {ticket.transcriptUrl ? (
                  <a
                    href={ticket.transcriptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[var(--lp-accent)] hover:underline"
                  >
                    Ver transcript
                  </a>
                ) : (
                  <span className="text-[var(--lp-muted)]">No disponible</span>
                )}
              </Row>
            </>
          ) : null}
          {duration && <Row label={isOpen ? 'Abierto hace' : 'Duración'}>{duration}</Row>}
        </dl>
      )}
    </Modal>
  );
}
