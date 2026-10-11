'use client';

import { createContext, useContext, type ReactNode } from 'react';

export type CurrentGuild = {
  id: string;
  name: string;
  iconUrl: string | null;
};

type GuildContextValue = {
  guild: CurrentGuild;
  loading: boolean;
};

const GuildContext = createContext<GuildContextValue | null>(null);

export function GuildProvider({
  guild,
  loading = false,
  children,
}: {
  guild: CurrentGuild;
  loading?: boolean;
  children: ReactNode;
}) {
  return <GuildContext.Provider value={{ guild, loading }}>{children}</GuildContext.Provider>;
}

export function useCurrentGuild() {
  return useContext(GuildContext)?.guild ?? null;
}

/** True while /api/guilds is still loading (cold open / bookmark). */
export function useGuildLoading() {
  return useContext(GuildContext)?.loading ?? false;
}
