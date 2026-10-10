import { hasManageGuild } from './discord';

export function decideGuildAccess(input: {
  hasUser: boolean;
  botPresent: boolean;
  permissions: string | null;
}): { ok: true } | { ok: false; status: 401 | 403; error: string } {
  if (!input.hasUser) return { ok: false, status: 401, error: 'Unauthorized' };
  if (!input.botPresent) return { ok: false, status: 403, error: 'Forbidden' };
  if (!input.permissions || !hasManageGuild(input.permissions)) {
    return { ok: false, status: 403, error: 'Forbidden' };
  }
  return { ok: true };
}
