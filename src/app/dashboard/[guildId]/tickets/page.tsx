'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useChannels, useRoles } from '@/hooks/useGuildSettings';
import { Card, Field, HintLink, PageHeader, inputClass } from '@/components/ui';
import { ChannelSelect } from '@/components/ChannelSelect';
import { SectionLoader } from '@/components/PageLoader';
import { Icons } from '@/components/Icons';
import { ConfirmDialog, Modal } from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { EMPTY_PANEL_DRAFT, PanelConfigFields } from '@/components/tickets/PanelConfigFields';
import { normalizeHex } from '@/lib/guildConfig';
import { isSnowflake } from '@/lib/snowflake';
import { cachedFetchJson, invalidateClientCache } from '@/lib/clientCache';
import {
  DEFAULT_PANEL_COLOR,
  MAX_PANELS,
  type Panel,
  type PanelConfig,
  type TicketSummary,
} from '@/lib/tickets';
import { TicketDetailsModal, TicketStatusBadge, formatWhen } from '@/components/tickets/TicketDetails';

const TICKETS_TTL = 60_000;
const TICKETS_PER_PAGE = 3;

type TicketFilter = 'open' | 'closed';

type ModalMode = 'create' | 'link';

type PendingAction =
  | { kind: 'unlink'; messageId: string; label: string }
  | { kind: 'delete'; messageId: string; label: string }
  | { kind: 'closeTicket'; channelId: string; label: string };

const CONFIRM_TEXT: Record<PendingAction['kind'], { title: string; description: string; confirm: string }> = {
  unlink: {
    title: '¿Desvincular este panel?',
    description: 'El mensaje sigue en Discord, pero su botón dejará de abrir tickets. Puedes volver a vincularlo.',
    confirm: 'Desvincular',
  },
  delete: {
    title: '¿Eliminar este panel?',
    description: 'Se borra el mensaje del panel en Discord y su configuración. Los tickets abiertos no se tocan.',
    confirm: 'Eliminar panel',
  },
  closeTicket: {
    title: '¿Cerrar y borrar este ticket?',
    description:
      'Se borra el canal del ticket (y su categoría si queda vacía) sin transcript ni valoración. Úsalo para tickets atascados.',
    confirm: 'Cerrar ticket',
  },
};

async function ticketsRequest(
  guildId: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body?: unknown,
  query = ''
) {
  const res = await fetch(`/api/guilds/${guildId}/tickets${query}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || 'Error');
  return d as { panel?: Panel };
}

export default function TicketsPage() {
  const { guildId } = useParams() as { guildId: string };
  const channels = useChannels(guildId);
  const { showToast, toastNode } = useToast();

  const [panels, setPanels] = useState<Panel[]>([]);
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [ticketFilter, setTicketFilter] = useState<TicketFilter>('open');
  const [ticketPage, setTicketPage] = useState(0);
  const [detail, setDetail] = useState<TicketSummary | null>(null);
  const [maxPanels, setMaxPanels] = useState(MAX_PANELS);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<PanelConfig>({ ...EMPTY_PANEL_DRAFT });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<PendingAction | null>(null);

  const [modalMode, setModalMode] = useState<ModalMode | null>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const [formChannelId, setFormChannelId] = useState('');
  const [formMessageId, setFormMessageId] = useState('');
  const [formDraft, setFormDraft] = useState<PanelConfig>({ ...EMPTY_PANEL_DRAFT });
  const [formError, setFormError] = useState<string | null>(null);
  const roles = useRoles(guildId, modalMode != null || configOpen);

  const closeModal = useCallback(() => {
    if (saving) return;
    setModalMode(null);
    setFormError(null);
  }, [saving]);

  const ticketsUrl = `/api/guilds/${guildId}/tickets`;

  const load = useCallback(async (fresh = true) => {
    setLoading(true);
    try {
      // Siempre frescos: un panel creado con /ticket panel no debe quedar oculto por caché.
      if (fresh) invalidateClientCache(ticketsUrl);
      const d = await cachedFetchJson<{ panels?: Panel[]; tickets?: TicketSummary[]; maxPanels?: number }>(
        ticketsUrl,
        fresh ? 0 : TICKETS_TTL
      );
      const nextPanels: Panel[] = d.panels || [];
      setPanels(nextPanels);
      setTickets(d.tickets || []);
      setMaxPanels(Number(d.maxPanels) || MAX_PANELS);
      setSelected((prev) =>
        prev && nextPanels.some((p) => p.messageId === prev) ? prev : nextPanels[0]?.messageId || null
      );
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Error al cargar');
      setPanels([]);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [ticketsUrl, showToast]);

  useEffect(() => {
    void load(true);
  }, [load]);

  useEffect(() => {
    const p = panels.find((x) => x.messageId === selected);
    setDraft({ ...EMPTY_PANEL_DRAFT, ...p?.config });
  }, [selected, panels]);

  function openConfig(panel: Panel) {
    setSelected(panel.messageId);
    setDraft({ ...EMPTY_PANEL_DRAFT, ...panel.config });
    setConfigOpen(true);
  }

  function openModal(mode: ModalMode) {
    setFormError(null);
    setFormMessageId('');
    setFormChannelId('');
    setFormDraft({ ...EMPTY_PANEL_DRAFT });
    setModalMode(mode);
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    try {
      const d = await ticketsRequest(guildId, 'PATCH', {
        messageId: selected,
        config: draft,
        channelId: draft.canal_panel_id || undefined,
      });
      showToast('ok', 'Panel guardado');
      setConfigOpen(false);
      invalidateClientCache(ticketsUrl);
      setPanels((prev) =>
        prev.map((p) => (p.messageId === selected ? { ...p, config: d.panel?.config || draft } : p))
      );
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Error');
    } finally {
      setSaving(false);
    }
  }

  async function runPending() {
    if (!pending) return;
    setSaving(true);
    try {
      if (pending.kind === 'closeTicket') {
        await ticketsRequest(guildId, 'DELETE', undefined, `?channelId=${pending.channelId}`);
        setTickets((prev) => prev.filter((t) => t.channelId !== pending.channelId));
        setDetail(null);
        showToast('ok', 'Ticket cerrado');
      } else {
        await ticketsRequest(guildId, 'PATCH', {
          messageId: pending.messageId,
          delete: true,
          deleteMessage: pending.kind === 'delete',
        });
        const next = panels.filter((p) => p.messageId !== pending.messageId);
        setPanels(next);
        setSelected((prev) => (prev === pending.messageId ? next[0]?.messageId || null : prev));
        setConfigOpen(false);
        showToast('ok', pending.kind === 'delete' ? 'Panel eliminado' : 'Panel desvinculado');
      }
      invalidateClientCache(ticketsUrl);
      setPending(null);
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Error');
    } finally {
      setSaving(false);
    }
  }

  async function submitModal() {
    setFormError(null);
    const messageId = formMessageId.trim();
    if (!formChannelId) return setFormError('Elige un canal');
    if (!formDraft.rol_staff1) return setFormError('Elige el rol staff 1');
    if (modalMode === 'link' && !isSnowflake(messageId)) {
      return setFormError('Pega el ID del mensaje del panel');
    }

    setSaving(true);
    try {
      const d =
        modalMode === 'create'
          ? await ticketsRequest(guildId, 'POST', { channelId: formChannelId, config: formDraft })
          : await ticketsRequest(guildId, 'PATCH', {
              messageId,
              channelId: formChannelId,
              link: true,
              config: formDraft,
            });
      setModalMode(null);
      showToast('ok', modalMode === 'create' ? 'Panel creado y enviado al canal' : 'Panel vinculado');
      await load(true);
      setSelected(d.panel?.messageId || messageId || null);
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <SectionLoader />;

  const canAddMore = panels.length < maxPanels;
  const channelName = (id?: string | null) =>
    channels.find((c) => c.id === id)?.name || id?.slice(-4) || '—';
  const panelLabel = (p: Panel) => p.config.canal_panel_nombre || channelName(p.config.canal_panel_id);
  const ticketLabel = (t: TicketSummary) => t.channelName || channelName(t.channelId);
  const isCreate = modalMode === 'create';
  const openCount = tickets.filter((t) => t.status !== 'closed').length;
  const filteredTickets = tickets.filter((t) =>
    ticketFilter === 'open' ? t.status !== 'closed' : t.status === 'closed'
  );
  const ticketPages = Math.max(1, Math.ceil(filteredTickets.length / TICKETS_PER_PAGE));
  const safeTicketPage = Math.min(ticketPage, ticketPages - 1);
  const visibleTickets = filteredTickets.slice(
    safeTicketPage * TICKETS_PER_PAGE,
    safeTicketPage * TICKETS_PER_PAGE + TICKETS_PER_PAGE
  );

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        kicker="Soporte"
        title="Tickets"
        description="Paneles de soporte: staff, logs, color y valoración. Los paneles del comando /ticket panel aparecen aquí."
        stats={[
          { label: 'Paneles', value: loading ? '…' : `${panels.length} / ${maxPanels}` },
          { label: 'Abiertos', value: loading ? '…' : String(openCount) },
          { label: 'Cerrados', value: loading ? '…' : String(tickets.length - openCount) },
        ]}
      />
      {toastNode}

      <Card
        variant="flat"
        title="Paneles"
        description={
          panels.length
            ? `${panels.length} de ${maxPanels} activos.`
            : 'Publica o vincula un panel para que los miembros abran tickets.'
        }
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => void load(true)}
              className="lp-btn-ghost lp-btn-sm"
            >
              <Icons.reset size={13} />
              Actualizar
            </button>
            {canAddMore && (
              <>
                <button type="button" onClick={() => openModal('link')} className="lp-btn-ghost lp-btn-sm">
                  Vincular
                </button>
                <button type="button" onClick={() => openModal('create')} className="lp-btn-primary lp-btn-sm">
                  Crear
                </button>
              </>
            )}
          </div>
        }
      >
        {panels.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center sm:py-12">
            <Icons.ticket size={28} className="mb-3 text-[var(--lp-muted-soft)]" />
            <p className="text-sm font-semibold text-white">Aún no hay paneles</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--lp-muted)]">
              Usa Crear, o Vincular si lo publicaste a mano / con el comando. Si acabas de crearlo, pulsa Actualizar.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--lp-border)] border-y border-[var(--lp-border)]">
            {panels.map((p) => (
              <li key={p.messageId} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: normalizeHex(p.config.color_embed, DEFAULT_PANEL_COLOR) }}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-white">#{panelLabel(p)}</div>
                  <div className="truncate font-mono text-[12px] text-[var(--lp-muted-soft)]">{p.messageId}</div>
                </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1 pl-[1.375rem] sm:pl-0">
                  <button
                    type="button"
                    onClick={() => openConfig(p)}
                    className="rounded-lg px-2.5 py-1 text-[13px] font-medium text-[var(--lp-muted)] transition hover:bg-[var(--lp-bg-soft)] hover:text-white"
                  >
                    Configuración
                  </button>
                  <button
                    type="button"
                    onClick={() => setPending({ kind: 'unlink', messageId: p.messageId, label: panelLabel(p) })}
                    className="rounded-lg px-2.5 py-1 text-[13px] font-medium text-[var(--lp-muted)] transition hover:bg-[var(--lp-bg-soft)] hover:text-white"
                  >
                    Desvincular
                  </button>
                  <button
                    type="button"
                    onClick={() => setPending({ kind: 'delete', messageId: p.messageId, label: panelLabel(p) })}
                    className="rounded-lg px-2.5 py-1 text-[13px] font-medium text-red-300 transition hover:bg-[var(--lp-danger-bg)] hover:text-red-200"
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <HintLink
          href={`/dashboard/${guildId}/custom`}
          description="La bienvenida, el reclamado, la pausa, la reanudación y el cierre se editan en"
          action="Personalización"
        />
      </Card>

      <Card
        variant="flat"
        title="Tickets"
        description={
          ticketFilter === 'open'
            ? `${openCount} abiertos. Toca uno para ver sus detalles.`
            : 'Últimos tickets cerrados, con motivo y valoración.'
        }
        actions={
          <div role="tablist" className="flex rounded-full border border-[var(--lp-border)] bg-[var(--lp-sunken)] p-0.5">
            {(['open', 'closed'] as const).map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={ticketFilter === f}
                onClick={() => {
                  setTicketFilter(f);
                  setTicketPage(0);
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  ticketFilter === f
                    ? 'bg-[var(--lp-raised)] text-white shadow-sm'
                    : 'text-[var(--lp-muted)] hover:text-white'
                }`}
              >
                {f === 'open' ? `Abiertos${openCount ? ` · ${openCount}` : ''}` : 'Cerrados'}
              </button>
            ))}
          </div>
        }
      >
        {filteredTickets.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-center">
            <Icons.list size={26} className="mb-3 text-[var(--lp-muted-soft)]" />
            <p className="text-sm font-semibold text-white">
              {ticketFilter === 'open' ? 'No hay tickets abiertos' : 'Aún no hay tickets cerrados'}
            </p>
            <p className="mt-1 max-w-sm text-sm text-[var(--lp-muted)]">
              {ticketFilter === 'open'
                ? 'Cuando alguien abra uno en el servidor, aparecerá aquí.'
                : 'Los tickets cerrados con el bot aparecen aquí con su resumen.'}
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-[var(--lp-border)] border-y border-[var(--lp-border)]">
              {visibleTickets.map((t) => (
                <li key={t.channelId}>
                  <button
                    type="button"
                    onClick={() => setDetail(t)}
                    className="flex w-full items-center gap-3 px-2 py-3 text-left transition hover:bg-[var(--lp-bg-soft)]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-white">#{ticketLabel(t)}</div>
                      <div className="truncate text-[13px] text-[var(--lp-muted)]">{t.subject || 'Sin asunto'}</div>
                    </div>
                    <TicketStatusBadge status={t.status} />
                    <span className="hidden w-36 shrink-0 text-right text-[12px] text-[var(--lp-muted-soft)] tabular-nums sm:block">
                      {formatWhen(t.status === 'closed' ? t.closeTime : t.openTime)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {filteredTickets.length > TICKETS_PER_PAGE && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  disabled={safeTicketPage <= 0}
                  onClick={() => setTicketPage((p) => Math.max(0, p - 1))}
                  className="lp-btn-text disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="text-[12px] text-[var(--lp-muted-soft)] tabular-nums">
                  {safeTicketPage + 1} / {ticketPages}
                </span>
                <button
                  type="button"
                  disabled={safeTicketPage >= ticketPages - 1}
                  onClick={() => setTicketPage((p) => Math.min(ticketPages - 1, p + 1))}
                  className="lp-btn-text disabled:opacity-40"
                >
                  Siguiente
                </button>
              </div>
            )}
          </>
        )}
      </Card>

      <TicketDetailsModal
        guildId={guildId}
        ticket={detail}
        channelLabel={detail ? ticketLabel(detail) : ''}
        busy={saving}
        onClose={() => setDetail(null)}
        onForceClose={(t) => setPending({ kind: 'closeTicket', channelId: t.channelId, label: ticketLabel(t) })}
      />

      <Modal
        open={configOpen}
        onClose={() => {
          if (!saving) setConfigOpen(false);
        }}
        title={`#${draft.canal_panel_nombre || channelName(draft.canal_panel_id)}`}
        description="Staff, logs, color y valoración de este panel."
        footer={
          <>
            <button
              type="button"
              onClick={() =>
                selected &&
                setPending({
                  kind: 'unlink',
                  messageId: selected,
                  label: draft.canal_panel_nombre || channelName(draft.canal_panel_id),
                })
              }
              disabled={saving}
              className="lp-btn-ghost lp-btn-danger mr-auto"
            >
              Desvincular
            </button>
            <button type="button" onClick={() => setConfigOpen(false)} className="lp-btn-ghost" disabled={saving}>
              Cancelar
            </button>
            <button type="button" onClick={save} disabled={saving} className="lp-btn-primary">
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </>
        }
      >
        <PanelConfigFields value={draft} onChange={setDraft} roles={roles} channels={channels} />
      </Modal>

      <Modal
        open={modalMode != null}
        onClose={closeModal}
        title={isCreate ? 'Crear panel' : 'Vincular panel'}
        description={
          isCreate
            ? 'Se publica el embed con botón en el canal y se guarda la config.'
            : 'Conecta un mensaje de panel que ya esté en Discord.'
        }
        footer={
          <>
            <button type="button" onClick={closeModal} className="lp-btn-ghost" disabled={saving}>
              Cancelar
            </button>
            <button type="button" onClick={submitModal} disabled={saving} className="lp-btn-primary">
              {saving
                ? isCreate
                  ? 'Publicando…'
                  : 'Vinculando…'
                : isCreate
                  ? 'Crear y enviar'
                  : 'Vincular'}
            </button>
          </>
        }
      >
        <ChannelSelect
          label={isCreate ? 'Canal de publicación' : 'Canal del mensaje'}
          subtitle={
            isCreate
              ? '¿Dónde quieres publicar el panel con el botón de tickets?'
              : '¿En qué canal está el mensaje del panel?'
          }
          value={formChannelId}
          onChange={setFormChannelId}
          channels={channels}
          types={[0, 5]}
        />
        {!isCreate && (
          <Field label="ID del mensaje" subtitle="¿Cuál es el ID del mensaje? Clic derecho → Copiar ID.">
            <input
              className={inputClass}
              value={formMessageId}
              onChange={(e) => setFormMessageId(e.target.value.replace(/\D/g, '').slice(0, 20))}
              placeholder="1234567890123456789"
              inputMode="numeric"
              autoFocus
            />
          </Field>
        )}
        <PanelConfigFields value={formDraft} onChange={setFormDraft} roles={roles} channels={channels} />
        {formError && <p className="text-sm text-red-300">{formError}</p>}
      </Modal>

      <ConfirmDialog
        open={pending != null}
        title={pending ? CONFIRM_TEXT[pending.kind].title : ''}
        description={pending ? `#${pending.label} — ${CONFIRM_TEXT[pending.kind].description}` : ''}
        confirmLabel={pending ? CONFIRM_TEXT[pending.kind].confirm : ''}
        danger
        busy={saving}
        onConfirm={runPending}
        onClose={() => {
          if (!saving) setPending(null);
        }}
      />
    </div>
  );
}
