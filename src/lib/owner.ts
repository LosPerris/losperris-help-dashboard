/** Discord user id from OWNER_ID. Empty = nadie es owner (seguro para forks). */
export const DASHBOARD_OWNER_ID = (process.env.OWNER_ID || '').trim();

export function isDashboardOwner(userId: string | null | undefined): boolean {
  return Boolean(DASHBOARD_OWNER_ID && userId && userId === DASHBOARD_OWNER_ID);
}
