'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, Field, HintLink, Toggle, ToggleGrid, SaveBar, PageHeader } from '@/components/ui';
import { ConfirmDialog } from '@/components/Modal';
import { SectionLoader } from '@/components/PageLoader';
import { fetchJson } from '@/lib/fetchJson';
import { useGuildSettings } from '@/hooks/useGuildSettings';
import { Icons } from '@/components/Icons';
import { useLocale, useT } from '@/components/I18nProvider';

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
  const t = useT();
  const locale = useLocale();
  const dateLocale = locale === 'en' ? 'en-US' : 'es';
  const [items, setItems] = useState<TranscriptItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [pending, setPending] = useState<TranscriptItem | null>(null);
  const [deleting, setDeleting] = useState(false);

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
      setListError(e instanceof Error ? e.message : t('transcripts.loadError'));
    } finally {
      setListLoading(false);
    }
  }, [guildId, t]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  async function removePending() {
    if (!pending) return;
    setDeleting(true);
    setListError(null);
    try {
      const res = await fetch(`/api/guilds/${guildId}/transcripts?id=${pending.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error || t('transcripts.deleteError'));
      setItems((prev) => prev.filter((item) => item.id !== pending.id));
      setPending(null);
    } catch (e) {
      setListError(e instanceof Error ? e.message : t('transcripts.deleteError'));
    } finally {
      setDeleting(false);
    }
  }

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
        kicker={t('transcripts.kicker')}
        title={t('transcripts.title')}
        description={t('transcripts.description')}
        stats={[
          { label: t('transcripts.saved'), value: listLoading ? '…' : `${sorted.length} / 10` },
          {
            label: t('transcripts.images'),
            value: saveImages ? t('transcripts.imagesInHtml') : t('transcripts.imagesDiscord'),
          },
          {
            label: t('transcripts.footer'),
            value: footer.trim() ? t('transcripts.footerCustom') : t('transcripts.footerDefault'),
          },
        ]}
      />

      <Card title={t('transcripts.options')} description={t('transcripts.optionsDesc')}>
        <HintLink
          href={`/dashboard/${guildId}/tickets`}
          description={t('transcripts.ticketsHint')}
          action={t('transcripts.ticketsAction')}
        />
        <Field label={t('transcripts.file')}>
          <ToggleGrid>
            <Toggle
              label={t('transcripts.saveImages')}
              hint={t('transcripts.saveImagesHint')}
              checked={saveImages}
              onChange={(v) => set('transcript_save_images', v)}
            />
          </ToggleGrid>
        </Field>
        <Field label={t('transcripts.footerLabel')} subtitle={t('transcripts.footerHint')}>
          <input
            value={footer}
            onChange={(e) => set('transcript_footer', e.target.value)}
            placeholder={t('transcripts.footerPlaceholder')}
            maxLength={120}
            className="w-full rounded-xl border border-[var(--lp-border)] bg-[var(--lp-sunken)] px-3 py-2.5 text-sm text-white outline-none placeholder:text-[var(--lp-muted)] focus:border-[var(--lp-accent)]"
          />
        </Field>
      </Card>

      <Card
        title={t('transcripts.history')}
        description={
          listLoading
            ? t('transcripts.historyLoading')
            : sorted.length
              ? t('transcripts.historyCount', { n: sorted.length })
              : t('transcripts.historyEmpty')
        }
        actions={
          <button
            type="button"
            onClick={() => void loadList()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lp-border)] px-2.5 py-1.5 text-xs text-[var(--lp-muted)] transition hover:border-[var(--lp-border-strong)] hover:text-white"
          >
            <Icons.reset size={12} />
            {t('common.refresh')}
          </button>
        }
      >
        {listLoading ? (
          <p className="text-sm text-[var(--lp-muted)]">{t('common.loading')}</p>
        ) : listError ? (
          <p className="text-sm text-red-300">{listError}</p>
        ) : sorted.length === 0 ? (
          <p className="text-sm text-[var(--lp-muted)]">{t('transcripts.empty')}</p>
        ) : (
          <ul className="divide-y divide-[var(--lp-border)] overflow-hidden rounded-xl border border-[var(--lp-border)]">
            {sorted.map((item) => {
              const channel = (item.channelName || item.channelId || 'ticket').replace(/^#/, '');
              const subject = item.title && item.title !== item.channelName ? item.title : null;
              const when = item.createdAt
                ? new Date(item.createdAt).toLocaleString(dateLocale, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })
                : '—';
              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 bg-[var(--lp-sunken)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--lp-text)]">#{channel}</div>
                    {subject ? (
                      <div className="mt-0.5 truncate text-[13px] text-[var(--lp-muted)]">{subject}</div>
                    ) : null}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-md border border-[var(--lp-border)] px-2 py-0.5 text-[11px] text-[var(--lp-muted)]">
                        {when}
                      </span>
                      <span className="rounded-md border border-[var(--lp-border)] px-2 py-0.5 text-[11px] text-[var(--lp-muted)]">
                        {t('transcripts.messages', { n: item.messageCount })}
                      </span>
                      <span className="rounded-md border border-[var(--lp-border)] px-2 py-0.5 text-[11px] text-[var(--lp-muted)]">
                        {t('transcripts.people', { n: item.participantCount })}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-[var(--lp-border)] px-3 py-1.5 text-xs font-medium text-white transition hover:border-[var(--lp-accent)] hover:text-[var(--lp-accent)]"
                      >
                        {t('common.open')}
                      </a>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setPending(item)}
                      className="rounded-lg border border-[var(--lp-border)] px-3 py-1.5 text-xs font-medium text-[var(--lp-muted)] transition hover:border-red-400/60 hover:text-red-300"
                    >
                      {t('transcripts.delete')}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        open={pending != null}
        title={t('transcripts.confirmDeleteTitle')}
        description={t('transcripts.confirmDeleteDesc')}
        confirmLabel={t('transcripts.confirmDelete')}
        danger
        busy={deleting}
        onConfirm={() => void removePending()}
        onClose={() => {
          if (!deleting) setPending(null);
        }}
      />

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
