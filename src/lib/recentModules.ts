const PREFIX = 'lp-recent-modules:';
const MAX = 6;

export type RecentModule = { path: string; label: string; at: number };

export function readRecentModules(guildId: string): RecentModule[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PREFIX + guildId);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentModule[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x) => x && typeof x.path === 'string' && typeof x.label === 'string');
  } catch {
    return [];
  }
}

export function pushRecentModule(guildId: string, path: string, label: string) {
  if (typeof window === 'undefined' || !path) return;
  const next = [
    { path, label, at: Date.now() },
    ...readRecentModules(guildId).filter((x) => x.path !== path),
  ].slice(0, MAX);
  try {
    localStorage.setItem(PREFIX + guildId, JSON.stringify(next));
  } catch {
    /* ignore quota */
  }
}
