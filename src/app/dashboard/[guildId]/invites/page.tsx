'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, PageHeader, inputClass } from '@/components/ui';
import { cachedFetchJson } from '@/lib/clientCache';
import { SectionLoader } from '@/components/PageLoader';
import { useT } from '@/components/I18nProvider';

export default function InvitesPage() {
  const { guildId } = useParams() as { guildId: string };
  const t = useT();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [ownerOk, setOwnerOk] = useState<boolean | null>(null);

  useEffect(() => {
    cachedFetchJson<{ user: { isOwner?: boolean } | null }>('/api/auth/me', 300_000)
      .then((d) => setOwnerOk(Boolean(d.user?.isOwner)))
      .catch(() => setOwnerOk(false));
  }, []);

  async function createInvite() {
    setError(null);
    setCopied(false);
    setCreating(true);
    try {
      const res = await fetch(`/api/guilds/${guildId}/invites`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('invites.createError'));
        return;
      }
      setInviteUrl(data.invite?.url || null);
    } catch {
      setError(t('invites.createError'));
    } finally {
      setCreating(false);
    }
  }

  async function copyLink() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
    } catch {
      setError(t('invites.copyError'));
    }
  }

  if (ownerOk === null) return <SectionLoader />;
  if (!ownerOk) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title={t('invites.title')} description={t('invites.ownerOnly')} />
        <p className="mt-4 text-sm text-[var(--lp-muted)]">{t('invites.noAccess')}</p>
      </div>
    );
  }

  return (
    <div className="lp-stagger mx-auto max-w-2xl space-y-6">
      <PageHeader
        kicker={t('invites.kicker')}
        title={t('invites.title')}
        description={t('invites.description')}
      />

      <Card title={t('invites.linkTitle')} description={t('invites.linkDesc')}>
        <button type="button" disabled={creating} onClick={createInvite} className="lp-btn-primary w-full sm:w-auto">
          {creating ? t('invites.creating') : t('invites.generate')}
        </button>

        {error && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>
        )}

        {inviteUrl && (
          <div className="space-y-2 rounded-xl border border-[var(--lp-accent)]/30 bg-[var(--lp-accent-soft)] px-4 py-3">
            <p className="text-xs font-medium tracking-wide text-[var(--lp-accent)] uppercase">{t('invites.ready')}</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input className={inputClass} readOnly value={inviteUrl} onFocus={(e) => e.target.select()} />
              <button type="button" className="lp-btn-primary shrink-0" onClick={copyLink}>
                {copied ? t('invites.copied') : t('invites.copy')}
              </button>
            </div>
            <p className="text-xs text-[var(--lp-muted)]">{t('invites.readyHint')}</p>
          </div>
        )}
      </Card>
    </div>
  );
}
