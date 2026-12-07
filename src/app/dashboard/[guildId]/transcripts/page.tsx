'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, Field, Toggle, ToggleGrid, SaveBar, PageHeader } from '@/components/ui';
import { SectionLoader } from '@/components/PageLoader';
import { fetchJson } from '@/lib/fetchJson';
import { useGuildSettings } from '@/hooks/useGuildSettings';
import { Icons } from '@/components/Icons';

type TranscriptItem = {
  id: number;
  channelId: string;
  channelName: string;
  title: string;
  url: string;
  messageCount: number;
  participantCount: number;
  createdAt: string | null;
};

const KEYS = ['transcript_footer', 'transcript_save_images'] as const;

export default function TranscriptsPage() {
  const { guildId } = useParams() as { guildId: string };
  const { settings, set, loading, saving, dirty, message, clearMessage, save, reset, error } =
    useGuildSettings(guildId);
  const [items, setItems] = useState<TranscriptItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    if (!guildId) return;
    setListLoading(true);
    setListError(null);
    try {
      const data = await fetchJson<{ transcripts: TranscriptItem[] }>(
        `/api/guilds/${guildId}/transcripts`,
        { credentials: 'include', cache: 'no-store' }
      );
      setItems(Array.isArray(data.transcripts) ? data.transcripts : []);
    } catch (e) {
      setItems([]);
      setListError(e instanceof Error ? e.message : 'Error al cargar');
    } finally {
      setListLoading(false);
    }
  }, [guildId]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const footer = String(settings.transcript_footer || '');
  const saveImages = Boolean(settings.transcript_save_images);

  const sorted = useMemo(
    () => [...items].sort((a, b) => +new Date(b.createdAt || 0) - +new Date(a.createdAt || 0)),
    [items]
  );

  if (loading) return <SectionLoader />;
  if (error) return <p className="text-red-300">{error}</p>;

  return (
    <div className="lp-stagger mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Transcripts"
        description="HTML al cerrar un ticket. Se guardan los últimos 10 de este servidor."
      />

      <Card title="Opciones" description="Afectan a los transcripts nuevos al cerrar un ticket.">
        <Field label="Archivo">
          <ToggleGrid>
            <Toggle
              compact
              label="Guardar imágenes en el HTML"
              hint="Más pesado, pero no depende del CDN de Discord."
              checked={saveImages}
              onChange={(v) => set('transcript_save_images', v)}
            />
          </ToggleGrid>
        </Field>
        <Field
          label="Pie de página"
          subtitle="Usa {number} y {s} para el conteo (ej. Exportado {number} mensaje{s})."
        >
          <input
            value={footer}
            onChange={(e) => set('transcript_footer', e.target.value)}
            placeholder="LosPerris Help · {number} mensaje{s}"
            maxLength={120}
            className="w-full rounded-xl border border-[var(--lp-border)] bg-[var(--lp-sunken)] px-3 py-2.5 text-sm text-white outline-none placeholder:text-[var(--lp-muted)] focus:border-[var(--lp-accent)]"
          />
        </Field>
      </Card>

      <Card
        title="Últimos transcripts"
        description={
          listLoading
            ? 'Cargando historial…'
            : sorted.length
              ? `${sorted.length} de 10.`
              : 'Todavía no hay ninguno en este servidor.'
        }
        actions={
          <button
            type="button"
            onClick={() => void loadList()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] px-2.5 py-1.5 text-xs text-[var(--lp-muted)] transition hover:border-[var(--lp-border-strong)] hover:text-white"
          >
            <Icons.reset size={12} />
            Actualizar
          </button>
        }
      >
        {listLoading ? (
          <p className="text-sm text-[var(--lp-muted)]">Cargando…</p>
        ) : listError ? (
          <p className="text-sm text-red-300">{listError}</p>
        ) : sorted.length === 0 ? (
          <p className="text-sm text-[var(--lp-muted)]">
            Aún no hay transcripts. Se crean al cerrar un ticket con transcripts activos.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--lp-border)] overflow-hidden rounded-xl border border-[var(--lp-border)]">
            {sorted.map((t) => {
              const channel = (t.channelName || t.channelId || 'ticket').replace(/^#/, '');
              const subject = t.title && t.title !== t.channelName ? t.title : null;
              const when = t.createdAt
                ? new Date(t.createdAt).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' })
                : '—';
              return (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-4 bg-[var(--lp-sunken)] px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">#{channel}</div>
                    <div className="mt-1 truncate text-xs text-[var(--lp-muted)]">
                      {subject ? `${subject} · ` : ''}
                      {when} · {t.messageCount} msgs · {t.participantCount} personas
                    </div>
                  </div>
                  {t.url ? (
                    <a
                      href={t.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 rounded-lg border border-[var(--lp-border)] px-3 py-1.5 text-xs font-medium text-white transition hover:border-[var(--lp-accent)] hover:text-[var(--lp-accent)]"
                    >
                      Abrir
                    </a>
                  ) : (
                    <span className="shrink-0 text-xs text-[var(--lp-muted)]">Sin enlace</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <SaveBar
        dirty={dirty}
        saving={saving}
        message={message}
        onClearMessage={clearMessage}
        onSave={() => save([...KEYS])}
        onReset={reset}
      />
    </div>
  );
}
