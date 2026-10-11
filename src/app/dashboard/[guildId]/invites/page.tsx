'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useChannels } from '@/hooks/useGuildSettings';
import { Card, Field, NumberInput, PageHeader, inputClass } from '@/components/ui';
import { ChannelSelect } from '@/components/ChannelSelect';
import { SearchableDropdown } from '@/components/Dropdown';
import { cachedFetchJson } from '@/lib/clientCache';
import { SectionLoader } from '@/components/PageLoader';

const AGE_OPTIONS = [
  { id: '86400', primary: '24 horas' },
  { id: '3600', primary: '1 hora' },
  { id: '21600', primary: '6 horas' },
  { id: '43200', primary: '12 horas' },
  { id: '604800', primary: '7 días' },
  { id: '1800', primary: '30 minutos' },
  { id: '0', primary: 'Sin caducidad' },
];

export default function InvitesPage() {
  const { guildId } = useParams() as { guildId: string };
  const channels = useChannels(guildId);
  const [channelId, setChannelId] = useState('');
  const [maxUses, setMaxUses] = useState(1);
  const [maxAge, setMaxAge] = useState('86400');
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

  useEffect(() => {
    if (channelId) return;
    const first = channels.find((c) => c.type === 0 || c.type === 5);
    if (first) setChannelId(first.id);
  }, [channels, channelId]);

  async function createInvite() {
    setError(null);
    setInviteUrl(null);
    setCopied(false);
    if (!channelId) {
      setError('Elige un canal');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch(`/api/guilds/${guildId}/invites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelId,
          maxUses,
          maxAge: Number(maxAge),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'No se pudo crear la invitación');
        return;
      }
      setInviteUrl(data.invite?.url || null);
    } catch {
      setError('No se pudo crear la invitación');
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

  const ageLabel = AGE_OPTIONS.find((o) => o.id === maxAge)?.primary || '24 horas';

  if (ownerOk === null) return <SectionLoader />;
  if (!ownerOk) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Invitaciones" description="Esta herramienta es solo para el dueño del bot." />
        <p className="mt-4 text-sm text-zinc-300">No tienes acceso a esta sección.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Invitaciones"
        description="Solo tú. Links privados de un solo uso (o pocos usos), no invitaciones públicas permanentes."
      />

      <Card
        title="Nueva invitación"
        description="El bot necesita permiso para crear invitaciones en el canal elegido."
      >
        <ChannelSelect
          label="Canal"
          subtitle="El link entra al servidor por este canal."
          value={channelId}
          onChange={setChannelId}
          channels={channels}
          types={[0, 2, 5]}
          allowEmpty={false}
        />

        <Field label="Usos máximos" subtitle="1 = se gasta al primer acceso.">
          <NumberInput min={1} max={100} value={maxUses} onChange={setMaxUses} />
        </Field>

        <SearchableDropdown
          label="Caducidad"
          value={maxAge}
          display={ageLabel}
          onChange={setMaxAge}
          options={AGE_OPTIONS}
          placeholder="Duración"
          searchable={false}
        />

        <button
          type="button"
          disabled={creating || !channelId}
          onClick={createInvite}
          className="lp-btn-primary w-full sm:w-auto disabled:opacity-50"
        >
          {creating ? 'Creando…' : 'Crear invitación'}
        </button>

        {error && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        )}

        {inviteUrl && (
          <div className="space-y-2 rounded-xl border border-[var(--lp-accent)]/30 bg-[var(--lp-accent-soft)] px-4 py-3">
            <p className="text-xs font-medium tracking-wide text-[var(--lp-accent)] uppercase">Link listo</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                className={inputClass}
                readOnly
                value={inviteUrl}
                onFocus={(e) => e.target.select()}
              />
              <button type="button" className="lp-btn-primary shrink-0" onClick={copyLink}>
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <p className="text-xs text-zinc-300">
              Compártelo solo con quien deba entrar. Con 1 uso, el link deja de valer después.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
