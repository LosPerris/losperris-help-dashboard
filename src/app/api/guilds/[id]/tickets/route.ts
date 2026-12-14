import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { writeRateLimit } from '@/lib/rateLimit';
import { getGuildSettings, getSupabase, patchGuildSettings } from '@/lib/supabase';
import {
  DiscordApiError,
  deleteChannelMessage,
  deleteGuildChannel,
  fetchChannelMessage,
  fetchGuildChannels,
  fetchGuildInfo,
  fetchGuildMemberProfile,
  fetchGuildRoles,
  guildIconUrl,
  sendChannelMessage,
} from '@/lib/discord';
import { isSnowflake } from '@/lib/snowflake';
import { apiFailure } from '@/lib/apiError';
import {
  MAX_PANELS,
  MAX_PANEL_JSON,
  buildPanelMessage,
  findTextChannel,
  legacyPanelKey,
  listPanels,
  messageHasTicketButton,
  normalizePanelConfig,
  panelKey,
  validatePanelRefs,
  type TicketStats,
  type TicketSummary,
} from '@/lib/tickets';

type Ctx = { params: Promise<{ id: string }> };

const TICKET_COLUMNS = 'ticket_id, channel_id, user_id, created_at';
const ARCHIVE_COLUMNS =
  'channel_id, channel_name, subject, owner_id, claimed_by_id, closed_by_id, closed_by_is_owner, close_reason, open_time, close_time, rating, transcript_url';
const ARCHIVE_STATS_COLUMNS = 'claimed_by_id, open_time, close_time, rating, claimed_at';
const LIST_LIMIT = 25;
const MAX_PEOPLE = 3;
const STATS_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

function toMs(raw: unknown): number | null {
  const n = typeof raw === 'string' ? Number(raw) : (raw as number);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function str(raw: unknown): string | null {
  return typeof raw === 'string' && raw.trim() ? raw : null;
}

/** Perfiles para el modal de detalle: pocos ids, cacheados en `fetchGuildMemberProfile`. */
async function peopleResponse(guildId: string, raw: string) {
  const ids = [...new Set(raw.split(',').filter(isSnowflake))].slice(0, MAX_PEOPLE);
  const profiles = await Promise.all(ids.map((uid) => fetchGuildMemberProfile(guildId, uid)));
  const people: Record<string, { name: string; username: string; avatar: string | null }> = {};
  for (const p of profiles) if (p) people[p.id] = { name: p.name, username: p.username, avatar: p.avatar };
  return NextResponse.json({ people }, { headers: { 'Cache-Control': 'private, max-age=300' } });
}

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

function readConfig(body: unknown): Record<string, unknown> | null {
  const config = (body as { config?: unknown } | null)?.config;
  if (!config || typeof config !== 'object' || Array.isArray(config)) return null;
  return config as Record<string, unknown>;
}

function avg(nums: number[]): number | null {
  if (!nums.length) return null;
  return nums.reduce((s, n) => s + n, 0) / nums.length;
}

type ArchiveStatsRow = {
  claimed_by_id: string | null;
  open_time: unknown;
  close_time: unknown;
  rating: number | null;
  claimed_at?: unknown;
};

function computeTicketStats(openCount: number, archives: ArchiveStatsRow[]): TicketStats {
  const closeDurations: number[] = [];
  const claimDurations: number[] = [];
  const ratings: number[] = [];

  for (const row of archives) {
    const open = toMs(row.open_time);
    const close = toMs(row.close_time);
    if (open && close && close >= open) closeDurations.push(close - open);

    const claimedAt = toMs(row.claimed_at);
    if (row.claimed_by_id && open && claimedAt && claimedAt >= open) {
      claimDurations.push(claimedAt - open);
    }

    if (typeof row.rating === 'number' && row.rating > 0) ratings.push(row.rating);
  }

  return {
    openCount,
    closedCount: archives.length,
    avgClaimMs: avg(claimDurations),
    avgCloseMs: avg(closeDurations),
    avgRating: avg(ratings),
  };
}

export async function GET(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const peopleParam = req.nextUrl.searchParams.get('people');
  if (peopleParam != null) return peopleResponse(id, peopleParam);

  try {
    const db = getSupabase();
    const statsSince = Date.now() - STATS_WINDOW_MS;
    const [settings, open, archived, openCountRes, archiveStatsRes] = await Promise.all([
      getGuildSettings(id),
      db
        .from('tickets')
        .select(TICKET_COLUMNS)
        .eq('guild_id', id)
        .order('created_at', { ascending: false })
        .limit(LIST_LIMIT),
      db
        .from('ticket_archives')
        .select(ARCHIVE_COLUMNS)
        .eq('guild_id', id)
        .order('close_time', { ascending: false })
        .limit(LIST_LIMIT),
      db.from('tickets').select('ticket_id', { count: 'exact', head: true }).eq('guild_id', id),
      db
        .from('ticket_archives')
        .select(ARCHIVE_STATS_COLUMNS)
        .eq('guild_id', id)
        .gte('close_time', statsSince),
    ]);

    if (open.error) console.error('tickets list', open.error.message);
    if (archived.error) console.error('ticket archives list', archived.error.message);
    if (openCountRes.error) console.error('tickets open count', openCountRes.error.message);

    let archiveStatsRows: ArchiveStatsRow[] = [];
    if (archiveStatsRes.error) {
      // `claimed_at` puede no existir aún en todos los despliegues.
      const fallback = await db
        .from('ticket_archives')
        .select('claimed_by_id, open_time, close_time, rating')
        .eq('guild_id', id)
        .gte('close_time', statsSince);
      if (fallback.error) console.error('ticket archives stats', fallback.error.message);
      else archiveStatsRows = (fallback.data || []) as ArchiveStatsRow[];
    } else {
      archiveStatsRows = (archiveStatsRes.data || []) as ArchiveStatsRow[];
    }

    const openTickets: TicketSummary[] = (open.data || [])
      .filter((t) => isSnowflake(String(t.channel_id || '')))
      .map((t) => {
        const ch = String(t.channel_id);
        const claimedById = str(settings[`ticket_claimed_${ch}`]);
        const paused = Boolean(settings[`ticket_paused_${ch}`]);
        return {
          channelId: ch,
          channelName: null,
          subject: str(settings[`ticket_subject_${ch}`]),
          ownerId: String(t.user_id),
          claimedById,
          status: paused ? 'paused' : claimedById ? 'claimed' : 'open',
          openTime: toMs(t.created_at),
          closeTime: null,
          closedById: null,
          closedByOwner: false,
          closeReason: null,
          rating: null,
          transcriptUrl: null,
        };
      });

    const openIds = new Set(openTickets.map((t) => t.channelId));
    const closedTickets: TicketSummary[] = (archived.data || [])
      .filter((a) => !openIds.has(String(a.channel_id)))
      .map((a) => ({
        channelId: String(a.channel_id),
        channelName: str(a.channel_name),
        subject: str(a.subject),
        ownerId: String(a.owner_id),
        claimedById: str(a.claimed_by_id),
        status: 'closed',
        openTime: toMs(a.open_time),
        closeTime: toMs(a.close_time),
        closedById: str(a.closed_by_id),
        closedByOwner: Boolean(a.closed_by_is_owner),
        closeReason: str(a.close_reason),
        rating: typeof a.rating === 'number' ? a.rating : null,
        transcriptUrl: str(a.transcript_url),
      }));

    const openCount = openCountRes.error ? openTickets.length : (openCountRes.count ?? openTickets.length);
    const stats = computeTicketStats(openCount, archiveStatsRows);

    return NextResponse.json({
      panels: listPanels(settings),
      tickets: [...openTickets, ...closedTickets],
      maxPanels: MAX_PANELS,
      stats,
    });
  } catch (e: unknown) {
    return apiFailure(e, 'tickets get');
  }
}

/** Crea un panel nuevo: envía el embed al canal y guarda la config. */
export async function POST(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id, { revalidate: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const limited = writeRateLimit(access.user.id, id);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const channelId = (body as { channelId?: unknown } | null)?.channelId;
  const config = readConfig(body);

  if (typeof channelId !== 'string' || !isSnowflake(channelId)) return badRequest('Elige un canal');
  if (!config) return badRequest('config required');

  try {
    const [settings, channels, roles, guild] = await Promise.all([
      getGuildSettings(id),
      fetchGuildChannels(id),
      fetchGuildRoles(id),
      fetchGuildInfo(id),
    ]);
    if (listPanels(settings).length >= MAX_PANELS) return badRequest(`Máximo ${MAX_PANELS} paneles`);

    const ch = findTextChannel(channels, channelId);
    if (!ch) return badRequest('Canal no encontrado');

    const normalized = normalizePanelConfig(config, { id: ch.id, name: ch.name });
    const invalid = validatePanelRefs(normalized, roles, channels);
    if (invalid) return badRequest(invalid);

    const serialized = JSON.stringify(normalized);
    if (serialized.length > MAX_PANEL_JSON) return badRequest('config is too long');

    let msg: { id: string };
    try {
      msg = await sendChannelMessage(
        channelId,
        buildPanelMessage({
          language: settings.guild_language,
          guildName: guild.name,
          iconUrl: guildIconUrl(guild, 128),
          color: normalized.color_embed!,
        })
      );
    } catch (e: unknown) {
      if (e instanceof DiscordApiError && (e.status === 403 || e.status === 404)) {
        return badRequest('No se pudo enviar el panel. Revisa que el bot pueda escribir en ese canal.');
      }
      throw e;
    }

    if (!msg?.id || !isSnowflake(msg.id)) {
      return NextResponse.json({ error: 'Discord no devolvió el mensaje' }, { status: 502 });
    }

    try {
      await patchGuildSettings(id, { [panelKey(msg.id)]: serialized });
    } catch (e) {
      await deleteChannelMessage(channelId, msg.id).catch(() => {});
      throw e;
    }

    return NextResponse.json({ ok: true, panel: { messageId: msg.id, config: normalized } });
  } catch (e: unknown) {
    return apiFailure(e, 'tickets create');
  }
}

/** Cierra un ticket a la fuerza: canal, categoría vacía, fila y claves del bot. */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id, { revalidate: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const limited = writeRateLimit(access.user.id, id);
  if (limited) return limited;

  const channelId = req.nextUrl.searchParams.get('channelId');
  if (!channelId || !isSnowflake(channelId)) return badRequest('channelId required');

  try {
    const supabase = getSupabase();
    const { data: ticket, error } = await supabase
      .from('tickets')
      .select('ticket_id')
      .eq('guild_id', id)
      .eq('channel_id', channelId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!ticket) return NextResponse.json({ error: 'Ese ticket no existe' }, { status: 404 });

    const before = await fetchGuildChannels(id);
    const parentId = before.find((c) => c.id === channelId)?.parent_id || null;

    try {
      await deleteGuildChannel(id, channelId);
    } catch (e: unknown) {
      if (e instanceof DiscordApiError && e.status === 403) {
        return badRequest('El bot no tiene permiso para borrar ese canal.');
      }
      throw e;
    }

    if (parentId) {
      const after = await fetchGuildChannels(id);
      const parent = after.find((c) => c.id === parentId);
      const empty = !after.some((c) => c.parent_id === parentId);
      // Solo las categorías que crea el bot para cada ticket.
      if (parent && empty && parent.name.startsWith('Ticket de ')) {
        await deleteGuildChannel(id, parentId).catch(() => {});
      }
    }

    const { error: delError } = await supabase.from('tickets').delete().eq('ticket_id', ticket.ticket_id);
    if (delError) throw new Error(delError.message);

    await patchGuildSettings(id, {
      [`ticket_chan_${channelId}`]: null,
      [`ticket_config_${channelId}`]: null,
      [`ticket_claimed_${channelId}`]: null,
      [`ticket_subject_${channelId}`]: null,
      [`ticket_paused_${channelId}`]: null,
    });

    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    return apiFailure(e, 'tickets delete');
  }
}

/** Guarda, vincula (`link`) o quita (`delete`) la config de un panel. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id, { revalidate: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const limited = writeRateLimit(access.user.id, id);
  if (limited) return limited;

  const body = (await req.json().catch(() => null)) as {
    messageId?: unknown;
    channelId?: unknown;
    delete?: boolean;
    /** Con `delete`: también borra el mensaje del panel en Discord. */
    deleteMessage?: boolean;
    link?: boolean;
  } | null;
  const messageId = body?.messageId;
  if (typeof messageId !== 'string' || !isSnowflake(messageId)) return badRequest('messageId required');

  const key = panelKey(messageId);
  const legacyKey = legacyPanelKey(messageId);

  try {
    if (body?.delete) {
      if (body.deleteMessage) {
        const panel = listPanels(await getGuildSettings(id)).find((p) => p.messageId === messageId);
        const panelChannel = panel?.config.canal_panel_id;
        if (panelChannel && isSnowflake(panelChannel)) {
          try {
            await deleteChannelMessage(panelChannel, messageId);
          } catch (e: unknown) {
            if (!(e instanceof DiscordApiError && e.status === 404)) {
              if (e instanceof DiscordApiError && e.status === 403) {
                return badRequest('El bot no puede borrar ese mensaje. Bórralo a mano o usa Desvincular.');
              }
              throw e;
            }
          }
        }
      }
      await patchGuildSettings(id, { [key]: null, [legacyKey]: null });
      return NextResponse.json({ ok: true });
    }

    const config = readConfig(body);
    if (!config) return badRequest('config required');

    const [settings, channels, roles] = await Promise.all([
      getGuildSettings(id),
      fetchGuildChannels(id),
      fetchGuildRoles(id),
    ]);
    const existing = listPanels(settings);
    const isNew = !existing.some((p) => p.messageId === messageId);
    if (isNew && !body?.link) return badRequest('Ese panel no existe. Vincúlalo primero.');
    if (isNew && existing.length >= MAX_PANELS) return badRequest(`Máximo ${MAX_PANELS} paneles`);

    let channelMeta: { id: string; name: string } | undefined;
    const channelId = body?.channelId;
    if (channelId != null && channelId !== '') {
      if (typeof channelId !== 'string' || !isSnowflake(channelId)) return badRequest('channelId inválido');
      const ch = findTextChannel(channels, channelId);
      if (!ch) return badRequest('Canal no encontrado en el servidor');
      channelMeta = { id: ch.id, name: ch.name };
    }

    if (body?.link) {
      if (!channelMeta) return badRequest('Elige el canal del panel');
      try {
        const msg = await fetchChannelMessage(channelMeta.id, messageId);
        if (!messageHasTicketButton(msg)) {
          return badRequest(
            'Ese mensaje no es un panel de tickets (falta el botón). Usa /ticket panel o el ID del mensaje del panel.'
          );
        }
      } catch (e: unknown) {
        if (e instanceof DiscordApiError && (e.status === 404 || e.status === 403)) {
          return badRequest(
            'No se encontró el mensaje. Copia el ID del mensaje del panel y el canal correcto (el bot debe poder leerlo).'
          );
        }
        throw e;
      }
    }

    const normalized = normalizePanelConfig(config, channelMeta);
    const invalid = validatePanelRefs(normalized, roles, channels);
    if (invalid) return badRequest(invalid);

    const serialized = JSON.stringify(normalized);
    if (serialized.length > MAX_PANEL_JSON) return badRequest('config is too long');

    await patchGuildSettings(id, { [key]: serialized, [legacyKey]: null });
    return NextResponse.json({ ok: true, panel: { messageId, config: normalized } });
  } catch (e: unknown) {
    return apiFailure(e, 'tickets patch');
  }
}
