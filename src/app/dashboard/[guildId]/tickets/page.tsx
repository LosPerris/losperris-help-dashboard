'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useChannels, useRoles } from '@/hooks/useGuildSettings';
import { Card, Field, HintLink, PageHeader, Segmented, inputClass } from '@/components/ui';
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
  type TicketStats,
  type TicketSummary,
  formatTicketStatDuration,
} from '@/lib/tickets';
import { TicketDetailsModal, TicketStatusBadge, formatWhen } from '@/components/tickets/TicketDetails';
import { useLocale, useT } from '@/components/I18nProvider';

const TICKETS_TTL = 60_000;
const TICKETS_PER_PAGE = 3;

type TicketFilter = 'open' | 'closed';

type ModalMode = 'create' | 'link';

type PendingAction =
  | { kind: 'unlink'; messageId: string; label: string }
  | { kind: 'delete'; messageId: string; label: string }
  | { kind: 'closeTicket'; channelId: string; label: string };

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
  const t = useT();
  const locale = useLocale();
  const dateLocale = locale === 'en' ? 'en-US' : 'es-ES';

  const [panels, setPanels] = useState<Panel[]>([]);
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [ticketStats, setTicketStats] = useState<TicketStats | null>(null);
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

  const confirmText: Record<PendingAction['kind'], { title: string; description: string; confirm: string }> = {
    unlink: {
      title: t('tickets.confirmUnlinkTitle'),
      description: t('tickets.confirmUnlinkDesc'),
      confirm: t('tickets.confirmUnlink'),
    },
    delete: {
      title: t('tickets.confirmDeleteTitle'),
      description: t('tickets.confirmDeleteDesc'),
      confirm: t('tickets.confirmDelete'),
    },
    closeTicket: {
      title: t('tickets.confirmCloseTitle'),
      description: t('tickets.confirmCloseDesc'),
      confirm: t('tickets.confirmClose'),
    },
  };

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
      const d = await cachedFetchJson<{
        panels?: Panel[];
        tickets?: TicketSummary[];
        maxPanels?: number;
        stats?: TicketStats;
      }>(ticketsUrl, fresh ? 0 : TICKETS_TTL);
      const nextPanels: Panel[] = d.panels || [];
      setPanels(nextPanels);
      setTickets(d.tickets || []);
      setTicketStats(d.stats ?? null);
      setMaxPanels(Number(d.maxPanels) || MAX_PANELS);
      setSelected((prev) =>
        prev && nextPanels.some((p) => p.messageId === prev) ? prev : nextPanels[0]?.messageId || null
      );
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : t('tickets.loadError'));
      setPanels([]);
      setTickets([]);
      setTicketStats(null);
    } finally {
      setLoading(false);
    }
  }, [ticketsUrl, showToast, t]);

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
      showToast('ok', t('tickets.panelSaved'));
      setConfigOpen(false);
      invalidateClientCache(ticketsUrl);
      setPanels((prev) =>
        prev.map((p) => (p.messageId === selected ? { ...p, config: d.panel?.config || draft } : p))
      );
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : t('common.error'));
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
        setTickets((prev) => prev.filter((tk) => tk.channelId !== pending.channelId));
        setDetail(null);
        showToast('ok', t('tickets.ticketClosed'));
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
        showToast('ok', pending.kind === 'delete' ? t('tickets.panelDeleted') : t('tickets.panelUnlinked'));
      }
      invalidateClientCache(ticketsUrl);
      setPending(null);
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  async function submitModal() {
    setFormError(null);
    const messageId = formMessageId.trim();
    if (!formChannelId) return setFormError(t('tickets.pickChannel'));
    if (!formDraft.rol_staff1) return setFormError(t('tickets.pickStaff1'));
    if (modalMode === 'link' && !isSnowflake(messageId)) {
      return setFormError(t('tickets.pasteMessageId'));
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
      showToast('ok', modalMode === 'create' ? t('tickets.panelCreated') : t('tickets.panelLinked'));
      await load(true);
      setSelected(d.panel?.messageId || messageId || null);
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <SectionLoader />;

  const canAddMore = panels.length < maxPanels;
  const channelName = (id?: string | null) =>
    channels.find((c) => c.id === id)?.name || id?.slice(-4) || '—';
  const panelLabel = (p: Panel) => p.config.canal_panel_nombre || channelName(p.config.canal_panel_id);
  const ticketLabel = (tk: TicketSummary) => tk.channelName || channelName(tk.channelId);
  const isCreate = modalMode === 'create';
  const openCount = ticketStats?.openCount ?? tickets.filter((tk) => tk.status !== 'closed').length;
  const closedStatCount =
    ticketStats?.closedCount ?? tickets.filter((tk) => tk.status === 'closed').length;
  const filteredTickets = tickets.filter((tk) =>
    ticketFilter === 'open' ? tk.status !== 'closed' : tk.status === 'closed'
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
        kicker={t('tickets.kicker')}
        title={t('tickets.title')}
        description={t('tickets.description')}
        stats={[
          { label: t('tickets.statsOpen'), value: loading ? '…' : String(openCount) },
          { label: t('tickets.statsClosed'), value: loading ? '…' : String(closedStatCount) },
          {
            label: t('tickets.statsAvgClaim'),
            value: loading
              ? '…'
              : formatTicketStatDuration(ticketStats?.avgClaimMs, t),
          },
          {
            label: t('tickets.statsAvgClose'),
            value: loading
              ? '…'
              : formatTicketStatDuration(ticketStats?.avgCloseMs, t),
          },
          {
            label: t('tickets.statsAvgRating'),
            value:
              loading || ticketStats?.avgRating == null
                ? loading
                  ? '…'
                  : '—'
                : ticketStats.avgRating.toFixed(1),
          },
        ]}
      />
      {toastNode}

      <Card
        variant="flat"
        title={t('tickets.panelsTitle')}
        description={
          panels.length
            ? t('tickets.panelsDesc', { n: panels.length, max: maxPanels })
            : t('tickets.panelsEmptyDesc')
        }
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => void load(true)}
              className="lp-btn-ghost lp-btn-sm"
            >
              <Icons.reset size={13} />
              {t('common.refresh')}
            </button>
            {canAddMore && (
              <>
                <button type="button" onClick={() => openModal('link')} className="lp-btn-ghost lp-btn-sm">
                  {t('tickets.link')}
                </button>
                <button type="button" onClick={() => openModal('create')} className="lp-btn-primary lp-btn-sm">
                  {t('tickets.create')}
                </button>
              </>
            )}
          </div>
        }
      >
        {panels.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center sm:py-12">
            <Icons.ticket size={28} className="mb-3 text-[var(--lp-muted-soft)]" />
            <p className="text-sm font-semibold text-white">{t('tickets.noPanels')}</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--lp-muted)]">{t('tickets.noPanelsHint')}</p>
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
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="truncate text-sm font-medium text-white">#{panelLabel(p)}</div>
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                        p.config.transcript_enabled !== false
                          ? 'border-[var(--lp-accent)]/40 text-[var(--lp-accent)]'
                          : 'border-[var(--lp-border)] text-[var(--lp-muted-soft)]'
                      }`}
                    >
                      {p.config.transcript_enabled !== false ? t('tickets.transcriptOn') : t('tickets.transcriptOff')}
                    </span>
                  </div>
                  <div className="truncate font-mono text-[12px] text-[var(--lp-muted-soft)]">{p.messageId}</div>
                </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1 pl-[1.375rem] sm:pl-0">
                  <button
                    type="button"
                    onClick={() => openConfig(p)}
                    className="rounded-lg px-2.5 py-1 text-[13px] font-medium text-[var(--lp-muted)] transition hover:bg-[var(--lp-bg-soft)] hover:text-white"
                  >
                    {t('tickets.config')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPending({ kind: 'unlink', messageId: p.messageId, label: panelLabel(p) })}
                    className="rounded-lg px-2.5 py-1 text-[13px] font-medium text-[var(--lp-muted)] transition hover:bg-[var(--lp-bg-soft)] hover:text-white"
                  >
                    {t('tickets.unlink')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPending({ kind: 'delete', messageId: p.messageId, label: panelLabel(p) })}
                    className="rounded-lg px-2.5 py-1 text-[13px] font-medium text-red-300 transition hover:bg-[var(--lp-danger-bg)] hover:text-red-200"
                  >
                    {t('tickets.delete')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <HintLink
          href={`/dashboard/${guildId}/custom`}
          description={t('tickets.customHint')}
          action={t('tickets.customAction')}
        />
      </Card>

      <Card
        variant="flat"
        title={t('tickets.ticketsTitle')}
        description={
          ticketFilter === 'open'
            ? t('tickets.ticketsOpenDesc', { n: openCount })
            : t('tickets.ticketsClosedDesc')
        }
        actions={
          <Segmented
            ariaLabel={t('tickets.filterLabel')}
            value={ticketFilter}
            onChange={(f) => {
              setTicketFilter(f);
              setTicketPage(0);
            }}
            options={[
              { id: 'open', label: `${t('tickets.filterOpen')}${openCount ? ` · ${openCount}` : ''}` },
              { id: 'closed', label: t('tickets.filterClosed') },
            ]}
          />
        }
      >
        {filteredTickets.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-center">
            <Icons.list size={26} className="mb-3 text-[var(--lp-muted-soft)]" />
            <p className="text-sm font-semibold text-white">
              {ticketFilter === 'open' ? t('tickets.noOpen') : t('tickets.noClosed')}
            </p>
            <p className="mt-1 max-w-sm text-sm text-[var(--lp-muted)]">
              {ticketFilter === 'open' ? t('tickets.openHint') : t('tickets.closedHint')}
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-[var(--lp-border)] border-y border-[var(--lp-border)]">
              {visibleTickets.map((tk) => (
                <li key={tk.channelId}>
                  <button
                    type="button"
                    onClick={() => setDetail(tk)}
                    className="flex w-full items-center gap-3 px-2 py-3 text-left transition hover:bg-[var(--lp-bg-soft)]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-white">#{ticketLabel(tk)}</div>
                      <div className="truncate text-[13px] text-[var(--lp-muted)]">
                        {tk.subject || t('tickets.noSubject')}
                      </div>
                    </div>
                    <TicketStatusBadge status={tk.status} />
                    <span className="hidden w-36 shrink-0 text-right text-[12px] text-[var(--lp-muted-soft)] tabular-nums sm:block">
                      {formatWhen(tk.status === 'closed' ? tk.closeTime : tk.openTime, dateLocale)}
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
                  {t('tickets.prev')}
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
                  {t('tickets.next')}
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
        onForceClose={(tk) => setPending({ kind: 'closeTicket', channelId: tk.channelId, label: ticketLabel(tk) })}
      />

      <Modal
        open={configOpen}
        size="lg"
        onClose={() => {
          if (!saving) setConfigOpen(false);
        }}
        title={`#${draft.canal_panel_nombre || channelName(draft.canal_panel_id)}`}
        description={t('tickets.configDesc')}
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
              {t('tickets.unlink')}
            </button>
            <button type="button" onClick={() => setConfigOpen(false)} className="lp-btn-ghost" disabled={saving}>
              {t('common.cancel')}
            </button>
            <button type="button" onClick={save} disabled={saving} className="lp-btn-primary">
              {saving ? t('tickets.saving') : t('common.save')}
            </button>
          </>
        }
      >
        <PanelConfigFields value={draft} onChange={setDraft} roles={roles} channels={channels} />
      </Modal>

      <Modal
        open={modalMode != null}
        size="lg"
        onClose={closeModal}
        title={isCreate ? t('tickets.createTitle') : t('tickets.linkTitle')}
        description={isCreate ? t('tickets.createDesc') : t('tickets.linkDesc')}
        footer={
          <>
            <button type="button" onClick={closeModal} className="lp-btn-ghost" disabled={saving}>
              {t('common.cancel')}
            </button>
            <button type="button" onClick={submitModal} disabled={saving} className="lp-btn-primary">
              {saving
                ? isCreate
                  ? t('tickets.publishing')
                  : t('tickets.linking')
                : isCreate
                  ? t('tickets.createSend')
                  : t('tickets.link')}
            </button>
          </>
        }
      >
        <ChannelSelect
          label={isCreate ? t('tickets.publishChannel') : t('tickets.messageChannel')}
          subtitle={isCreate ? t('tickets.publishChannelHint') : t('tickets.messageChannelHint')}
          value={formChannelId}
          onChange={setFormChannelId}
          channels={channels}
          types={[0, 5]}
        />
        {!isCreate && (
          <Field label={t('tickets.messageId')} subtitle={t('tickets.messageIdHint')}>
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
        title={pending ? confirmText[pending.kind].title : ''}
        description={pending ? `#${pending.label} — ${confirmText[pending.kind].description}` : ''}
        confirmLabel={pending ? confirmText[pending.kind].confirm : ''}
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
