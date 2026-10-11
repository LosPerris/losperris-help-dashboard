'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useChannels, useRoles } from '@/hooks/useGuildSettings';
import { Card, Field, PageHeader, inputClass } from '@/components/ui';
import { ChannelSelect } from '@/components/ChannelSelect';
import { SectionLoader } from '@/components/PageLoader';
import { Icons } from '@/components/Icons';
import { ConfirmDialog, Modal } from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { EMPTY_PANEL_DRAFT, PanelConfigFields } from '@/components/tickets/PanelConfigFields';
import { normalizeHex } from '@/lib/guildConfig';
import { isSnowflake } from '@/lib/snowflake';
import { cachedFetchJson, invalidateClientCache } from '@/lib/clientCache';
import { DEFAULT_PANEL_COLOR, MAX_PANELS, type Panel, type PanelConfig } from '@/lib/tickets';

const TICKETS_TTL = 60_000;

type TicketRow = {
  ticket_id?: string | number;
  channel_id?: string;
  user_id?: string;
  created_at?: string | number;
  closed_at?: string | number | null;
};

type ModalMode = 'create' | 'link';

function formatWhen(raw?: string | number | null) {
  if (raw == null || raw === '') return '—';
  const d = new Date(typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : raw);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-ES');
}

async function ticketsRequest(guildId: string, method: 'POST' | 'PATCH', body: unknown) {
  const res = await fetch(`/api/guilds/${guildId}/tickets`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || 'Error');
  return d as { panel?: Panel };
}

export default function TicketsPage() {
  const { guildId } = useParams() as { guildId: string };
  const channels = useChannels(guildId);
  const roles = useRoles(guildId);
  const { showToast, toastNode } = useToast();

  const [panels, setPanels] = useState<Panel[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [maxPanels, setMaxPanels] = useState(MAX_PANELS);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<PanelConfig>({ ...EMPTY_PANEL_DRAFT });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const [modalMode, setModalMode] = useState<ModalMode | null>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const [formChannelId, setFormChannelId] = useState('');
  const [formMessageId, setFormMessageId] = useState('');
  const [formDraft, setFormDraft] = useState<PanelConfig>({ ...EMPTY_PANEL_DRAFT });
  const [formError, setFormError] = useState<string | null>(null);

  const closeModal = useCallback(() => {
    if (saving) return;
    setModalMode(null);
    setFormError(null);
  }, [saving]);

  const ticketsUrl = `/api/guilds/${guildId}/tickets`;

  const load = useCallback(async (fresh = false) => {
    setLoading(true);
    try {
      if (fresh) invalidateClientCache(ticketsUrl);
      const d = await cachedFetchJson<{ panels?: Panel[]; tickets?: TicketRow[]; maxPanels?: number }>(
        ticketsUrl,
        TICKETS_TTL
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
    load();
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

  async function remove() {
    if (!selected) return;
    setSaving(true);
    try {
      await ticketsRequest(guildId, 'PATCH', { messageId: selected, delete: true });
      invalidateClientCache(ticketsUrl);
      const next = panels.filter((p) => p.messageId !== selected);
      setPanels(next);
      setSelected(next[0]?.messageId || null);
      setConfigOpen(false);
      showToast('ok', 'Config eliminada');
    } catch (e: unknown) {
      showToast('err', e instanceof Error ? e.message : 'Error');
    } finally {
      setSaving(false);
      setConfirmRemove(false);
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
  const isCreate = modalMode === 'create';

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader title="Tickets" description="Paneles de soporte: staff, logs, color y valoración." />
      {toastNode}

      <Card
        title="Paneles"
        description={
          panels.length
            ? `${panels.length} de ${maxPanels} activos.`
            : 'Publica o vincula un panel para que los miembros abran tickets.'
        }
        actions={
          canAddMore && (
            <>
              <button type="button" onClick={() => openModal('link')} className="lp-btn-text">
                Vincular
              </button>
              <button type="button" onClick={() => openModal('create')} className="lp-btn-primary lp-btn-sm">
                Crear
              </button>
            </>
          )
        }
      >
        {panels.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center sm:py-12">
            <span className="mb-3 text-[var(--lp-muted)]">
              <Icons.ticket size={32} />
            </span>
            <p className="text-sm font-semibold text-white">Aún no hay paneles</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--lp-muted)]">Usa Crear o Vincular arriba a la derecha.</p>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {panels.map((p) => (
              <li key={p.messageId} className="flex items-center gap-3 py-2.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: normalizeHex(p.config.color_embed, DEFAULT_PANEL_COLOR) }}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-white">#{panelLabel(p)}</div>
                  <div className="truncate font-mono text-[11px] text-[var(--lp-muted)]">{p.messageId}</div>
                </div>
                <button type="button" onClick={() => openConfig(p)} className="lp-btn-text shrink-0">
                  Configuración
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Tickets recientes" description="Últimos tickets abiertos en el servidor.">
        {tickets.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-center">
            <span className="mb-3 text-[var(--lp-muted)]">
              <Icons.list size={28} />
            </span>
            <p className="text-sm font-semibold text-white">Aún no hay tickets</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--lp-muted)]">
              Cuando alguien abra uno en el servidor, aparecerá aquí.
            </p>
          </div>
        ) : (
          <ul className="space-y-1">
            {tickets.slice(0, 15).map((t, i) => (
              <li
                key={String(t.ticket_id ?? t.channel_id ?? i)}
                className="flex items-center justify-between gap-3 rounded-lg px-1 py-2.5 hover:bg-white/[0.03]"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm text-white">
                    {t.channel_id ? `#${channelName(t.channel_id)}` : `Ticket ${t.ticket_id ?? i + 1}`}
                  </div>
                  <div className="truncate font-mono text-xs text-[var(--lp-muted)]">{String(t.user_id || '—')}</div>
                </div>
                <div className="shrink-0 text-[11px] text-[var(--lp-muted)]">{formatWhen(t.created_at)}</div>
              </li>
            ))}
          </ul>
        )}
      </Card>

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
              onClick={() => setConfirmRemove(true)}
              disabled={saving}
              className="lp-btn-ghost lp-btn-danger mr-auto"
            >
              Quitar config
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
        open={confirmRemove}
        title="¿Quitar la config de este panel?"
        description="El mensaje en Discord no se borra, pero el botón dejará de abrir tickets."
        confirmLabel="Quitar config"
        danger
        busy={saving}
        onConfirm={remove}
        onClose={() => setConfirmRemove(false)}
      />
    </div>
  );
}
