'use client';

import { createContext, useContext, type ReactNode } from 'react';

export type CurrentGuild = {
  id: string;
  name: string;
  iconUrl: string | null;
};

const GuildContext = createContext<CurrentGuild | null>(null);

export function GuildProvider({
  guild,
  children,
}: {
  guild: CurrentGuild | null;
  children: ReactNode;
}) {
  return <GuildContext.Provider value={guild}>{children}</GuildContext.Provider>;
}

export function useCurrentGuild() {
  return useContext(GuildContext);
}
