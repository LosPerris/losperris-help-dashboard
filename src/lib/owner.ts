/** Same owner as the bot (OWNER_ID). Only this Discord user can generate the bot invite. */
export const DASHBOARD_OWNER_ID = process.env.OWNER_ID || '704153706500980746';

export function isDashboardOwner(userId?: string | null) {
  return Boolean(userId && userId === DASHBOARD_OWNER_ID);
}
