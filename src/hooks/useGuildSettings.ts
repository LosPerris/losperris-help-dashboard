'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchJson } from '@/lib/fetchJson';
import { cachedFetchJson, invalidateClientCache, setClientCache } from '@/lib/clientCache';

const SETTINGS_TTL = 45_000;
const CHANNELS_TTL = 5 * 60_000;
const ROLES_TTL = 5 * 60_000;

export function useGuildSettings(guildId: string) {
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [baseline, setBaseline] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(
    async (opts?: { fresh?: boolean }) => {
      setLoading(true);
      setError(null);
      const url = `/api/guilds/${guildId}/settings`;
      try {
        if (opts?.fresh) invalidateClientCache(url);
        const data = opts?.fresh
          ? await fetchJson<{ settings: Record<string, unknown> }>(url)
          : await cachedFetchJson<{ settings: Record<string, unknown> }>(url, SETTINGS_TTL);
        if (opts?.fresh) setClientCache(url, data, SETTINGS_TTL);
        setSettings(data.settings);
        setBaseline(data.settings);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Error');
      } finally {
        setLoading(false);
      }
    },
    [guildId]
  );

  useEffect(() => {
    // Always revalidate from server on mount — avoid stale "saved" cache from failed writes.
    load({ fresh: true });
  }, [load]);

  const dirty = useMemo(() => JSON.stringify(settings) !== JSON.stringify(baseline), [settings, baseline]);

  const set = useCallback((key: string, value: unknown) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setMessage(null);
  }, []);

  const setMany = useCallback((patch: Record<string, unknown>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    setMessage(null);
  }, []);

  const reset = useCallback(() => {
    setSettings(baseline);
    setMessage(null);
  }, [baseline]);

  const clearMessage = useCallback(() => setMessage(null), []);

  const save = useCallback(
    async (keys?: string[]) => {
      setSaving(true);
      setMessage(null);
      try {
        const patch: Record<string, unknown> = {};
        const source = keys ? keys : Object.keys(settings);
        for (const key of source) {
          if (JSON.stringify(settings[key]) !== JSON.stringify(baseline[key])) {
            patch[key] = settings[key] ?? null;
          }
        }
        if (!Object.keys(patch).length) {
          setMessage('Sin cambios');
          return;
        }
        await fetchJson<{ settings: Record<string, unknown> }>(`/api/guilds/${guildId}/settings`, {
          method: 'PATCH',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        invalidateClientCache(`/api/guilds/${guildId}/settings`);
        const fresh = await fetchJson<{ settings: Record<string, unknown> }>(
          `/api/guilds/${guildId}/settings?t=${Date.now()}`,
          { cache: 'no-store' }
        );
        for (const [key, value] of Object.entries(patch)) {
          if (value == null) continue;
          if (JSON.stringify(fresh.settings[key]) !== JSON.stringify(value)) {
            throw new Error('No se guardó en la base de datos');
          }
        }
        setClientCache(`/api/guilds/${guildId}/settings`, fresh, SETTINGS_TTL);
        setSettings(fresh.settings);
        setBaseline(fresh.settings);
        setMessage('Guardado');
      } catch (e: unknown) {
        setMessage(e instanceof Error ? e.message : 'Error al guardar');
      } finally {
        setSaving(false);
      }
    },
    [guildId, settings, baseline]
  );

  return {
    settings,
    baseline,
    set,
    setMany,
    loading,
    saving,
    dirty,
    error,
    message,
    clearMessage,
    save,
    reset,
    reload: () => load({ fresh: true }),
  };
}

export function useChannels(guildId: string) {
  const [channels, setChannels] = useState<{ id: string; name: string; type: number }[]>([]);
  useEffect(() => {
    let cancelled = false;
    cachedFetchJson<{ channels: { id: string; name: string; type: number }[] }>(
      `/api/guilds/${guildId}/channels`,
      CHANNELS_TTL
    )
      .then((d) => {
        if (!cancelled) setChannels(d.channels || []);
      })
      .catch(() => {
        if (!cancelled) setChannels([]);
      });
    return () => {
      cancelled = true;
    };
  }, [guildId]);
  return channels;
}

export function useRoles(guildId: string) {
  const [roles, setRoles] = useState<{ id: string; name: string; color: number }[]>([]);
  useEffect(() => {
    let cancelled = false;
    cachedFetchJson<{ roles: { id: string; name: string; color: number }[] }>(
      `/api/guilds/${guildId}/roles`,
      ROLES_TTL
    )
      .then((d) => {
        if (!cancelled) setRoles(d.roles || []);
      })
      .catch(() => {
        if (!cancelled) setRoles([]);
      });
    return () => {
      cancelled = true;
    };
  }, [guildId]);
  return roles;
}
