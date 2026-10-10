'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { useChannels, useRoles } from '@/hooks/useGuildSettings';
import {
  Card,
  Field,
  PageHeader,
  Toggle,
  ColorPicker,
  OptionCard,
  OptionGrid,
} from '@/components/ui';
import { ChannelSelect, RoleSelect } from '@/components/ChannelSelect';
import { SectionLoader } from '@/components/PageLoader';
import { Icons } from '@/components/Icons';
import { normalizeHex } from '@/lib/guildConfig';

type Panel = {
  messageId: string;
  config: {
    rol_staff1?: string;
    rol_staff2?: string;
    canal_logs?: string;
    color_embed?: string;
    pedir_valoracion?: boolean;
    canal_panel_id?: string;
    canal_panel_nombre?: string;
  };
};

type TicketRow = {
  id?: string;
  ticket_id?: string;
  channel_id?: string;
  user_id?: string;
  status?: string;
  created_at?: string;
};

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/15 bg-[#0a0a0b] px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-[var(--lp-accent)]">
        {icon}
      </span>
      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-zinc-400">{description}</p>
      </div>
    </div>
  );
}

export default function TicketsPage() {
  const { guildId } = useParams() as { guildId: string };
  const channels = useChannels(guildId);
  const roles = useRoles(guildId);
  const [panels, setPanels] = useState<Panel[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<Panel['config']>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    fetch(`/api/guilds/${guildId}/tickets`)
      .then((r) => r.json())
      .then((d) => {
        setPanels(d.panels || []);
        setTickets(d.tickets || []);
      })
      .finally(() => setLoading(false));
  }, [guildId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const p = panels.find((x) => x.messageId === selected);
    setDraft(p?.config || {});
  }, [selected, panels]);

  async function save() {
    if (!selected) return;
    setMsg(null);
    setSaving(true);
    const res = await fetch(`/api/guilds/${guildId}/tickets`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messageId: selected, config: draft }),
    });
    const d = await res.json();
    setMsg(res.ok ? 'Panel guardado' : d.error || 'Error');
    setSaving(false);
    if (res.ok) {
      setPanels((prev) => prev.map((p) => (p.messageId === selected ? { ...p, config: draft } : p)));
    }
  }

  async function remove() {
    if (!selected || !confirm('¿Eliminar config del panel? (no borra el mensaje en Discord)')) return;
    const res = await fetch(`/api/guilds/${guildId}/tickets`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messageId: selected, delete: true }),
    });
    if (res.ok) {
      setPanels((prev) => prev.filter((p) => p.messageId !== selected));
      setSelected(null);
    } else {
      setMsg('Error');
    }
  }

  if (loading) return <SectionLoader />;

  const selectedPanel = panels.find((p) => p.messageId === selected);
  const panelLabel =
    selectedPanel?.config?.canal_panel_nombre ||
    (selected ? `Panel · ${selected.slice(0, 10)}…` : '');

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Tickets"
        description="Edita paneles ya publicados (máx. 3). Para crear uno nuevo usa /ticket panel en Discord."
      />

      <Card
        title="Paneles"
        description={
          panels.length
            ? `${panels.length} panel${panels.length === 1 ? '' : 'es'} encontrado${panels.length === 1 ? '' : 's'}. Elige uno para editar.`
            : 'Los paneles se guardan cuando publicas uno con el bot.'
        }
      >
        {panels.length === 0 ? (
          <EmptyState
            icon={<Icons.ticket size={22} />}
            title="No hay paneles configurados"
            description="En Discord ejecuta /ticket panel, elige canal y roles. Luego vuelve aquí y recarga para editar color, logs y valoración."
          />
        ) : (
          <OptionGrid cols={2}>
            {panels.map((p) => {
              const name = p.config?.canal_panel_nombre || `#${(p.config?.canal_panel_id || '').slice(-4) || 'panel'}`;
              const hint = `ID ${p.messageId.slice(0, 12)}…`;
              return (
                <OptionCard
                  key={p.messageId}
                  selected={selected === p.messageId}
                  onSelect={() => setSelected(p.messageId)}
                  label={name}
                  hint={hint}
                  accent={normalizeHex(p.config?.color_embed, '#2ecc71')}
                />
              );
            })}
          </OptionGrid>
        )}
      </Card>

      {selected && (
        <Card title={panelLabel} description="Cambios de staff, logs, color y valoración del panel.">
          <RoleSelect
            label="Rol staff 1"
            subtitle="Rol principal con acceso a los tickets."
            value={draft.rol_staff1 || ''}
            onChange={(v) => setDraft((d) => ({ ...d, rol_staff1: v }))}
            roles={roles}
          />
          <RoleSelect
            label="Rol staff 2"
            subtitle="Rol secundario opcional."
            value={draft.rol_staff2 || ''}
            onChange={(v) => setDraft((d) => ({ ...d, rol_staff2: v || undefined }))}
            roles={roles}
            allowEmpty
          />
          <ChannelSelect
            label="Registro de este panel"
            subtitle="Aperturas y cierres de estos tickets. No es el canal de Logs del servidor."
            value={draft.canal_logs || ''}
            onChange={(v) => setDraft((d) => ({ ...d, canal_logs: v || undefined }))}
            channels={channels}
            types={[0, 5]}
          />
          <Field label="Color del embed" subtitle="Color de la barra del mensaje de tickets.">
            <ColorPicker
              value={normalizeHex(draft.color_embed, '#2ecc71')}
              fallback="#2ecc71"
              onChange={(v) => setDraft((d) => ({ ...d, color_embed: normalizeHex(v, '#2ecc71') }))}
            />
          </Field>
          <Toggle
            label="Pedir valoración"
            hint="Al cerrar el ticket, pedir valoración al usuario."
            checked={Boolean(draft.pedir_valoracion)}
            onChange={(v) => setDraft((d) => ({ ...d, pedir_valoracion: v }))}
          />
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="lp-btn-primary disabled:opacity-50"
            >
              {saving ? 'Guardando…' : 'Guardar panel'}
            </button>
            <button type="button" onClick={remove} className="lp-btn-ghost text-red-300 hover:border-red-500/40">
              Eliminar config
            </button>
          </div>
          {msg && (
            <p className={`text-sm ${msg.includes('Error') ? 'text-red-300' : 'text-emerald-300'}`}>{msg}</p>
          )}
        </Card>
      )}

      <Card title="Tickets recientes" description={`${tickets.length} registro${tickets.length === 1 ? '' : 's'} en la base de datos.`}>
        {tickets.length === 0 ? (
          <EmptyState
            icon={<Icons.list size={22} />}
            title="Sin tickets todavía"
            description="Cuando alguien abra un ticket en el servidor, aparecerá aquí un resumen reciente."
          />
        ) : (
          <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/10">
            {tickets.slice(0, 20).map((t, i) => (
              <li
                key={String(t.ticket_id || t.id || i)}
                className="flex flex-col gap-1 bg-[#0a0a0b] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm text-white">
                    {String(t.ticket_id || t.id || `Ticket ${i + 1}`)}
                  </div>
                  <div className="truncate text-xs text-zinc-400">
                    Usuario <span className="font-mono text-zinc-300">{String(t.user_id || '—')}</span>
                    {t.status ? ` · ${t.status}` : ''}
                  </div>
                </div>
                <div className="shrink-0 text-[11px] text-zinc-500">
                  {t.created_at ? new Date(t.created_at).toLocaleString('es-ES') : '—'}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
