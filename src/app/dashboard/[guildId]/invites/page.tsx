'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, PageHeader, inputClass } from '@/components/ui';
import { cachedFetchJson } from '@/lib/clientCache';
import { SectionLoader } from '@/components/PageLoader';

export default function InvitesPage() {
  const { guildId } = useParams() as { guildId: string };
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
        setError(data.error || 'No se pudo crear el enlace');
        return;
      }
      setInviteUrl(data.invite?.url || null);
    } catch {
      setError('No se pudo crear el enlace');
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
      setError('No se pudo copiar. Copia el link a mano.');
    }
  }

  if (ownerOk === null) return <SectionLoader />;
  if (!ownerOk) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Invitar el bot" description="Esta herramienta es solo para el dueño del bot." />
        <p className="mt-4 text-sm text-[var(--lp-muted)]">No tienes acceso a esta sección.</p>
      </div>
    );
  }

  return (
    <div className="lp-stagger mx-auto max-w-2xl space-y-6">
      <PageHeader
        kicker="Dueño"
        title="Invitar el bot"
        description="Enlace para añadir LosPerris Help a un servidor. No invita personas a este servidor."
      />

      <Card
        title="Enlace del bot"
        description="Al abrirlo, Discord pregunta en qué servidor instalar el bot. Los permisos se pueden ajustar ahí."
      >
        <button type="button" disabled={creating} onClick={createInvite} className="lp-btn-primary w-full sm:w-auto">
          {creating ? 'Creando…' : 'Generar enlace'}
        </button>

        {error && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>
        )}

        {inviteUrl && (
          <div className="space-y-2 rounded-xl border border-[var(--lp-accent)]/30 bg-[var(--lp-accent-soft)] px-4 py-3">
            <p className="text-xs font-medium tracking-wide text-[var(--lp-accent)] uppercase">Link listo</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input className={inputClass} readOnly value={inviteUrl} onFocus={(e) => e.target.select()} />
              <button type="button" className="lp-btn-primary shrink-0" onClick={copyLink}>
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <p className="text-xs text-[var(--lp-muted)]">Quien lo abra elige el servidor y confirma los permisos del bot.</p>
          </div>
        )}
      </Card>
    </div>
  );
}
