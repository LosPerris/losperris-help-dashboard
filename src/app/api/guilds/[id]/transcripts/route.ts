import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { writeRateLimit } from '@/lib/rateLimit';
import { getSupabase } from '@/lib/supabase';
import { apiFailure } from '@/lib/apiError';
import { isSnowflake } from '@/lib/snowflake';

const BUCKET = 'ticket-transcripts';

type Ctx = { params: Promise<{ id: string }> };

const MAX = 10;

export type TranscriptRow = {
  id: number;
  channelId: string;
  channelName: string;
  title: string;
  url: string;
  messageCount: number;
  participantCount: number;
  createdAt: string | null;
};

/** Reescribe localhost /t/ a la ruta pública actual. */
function publicUrl(guildId: string, channelId: string, stored: string): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || '')
    .toString()
    .replace(/\/$/, '');
  const origin = base
    ? base.startsWith('http')
      ? base
      : `https://${base}`
    : 'https://helpbot.losperris.dev';
  if (!stored || /localhost|127\.0\.0\.1|\/t\//i.test(stored)) {
    return `${origin}/transcripts/${guildId}/${channelId}`;
  }
  return stored;
}

/** Lista los últimos transcripts del servidor. */
export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    if (!isSnowflake(id)) return NextResponse.json({ error: 'Invalid guild' }, { status: 400 });

    const access = await assertGuildAccess(id);
    if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

    const db = getSupabase();
    const { data, error } = await db
      .from('transcripts')
      .select('id, channel_id, channel_name, title, url, message_count, participant_count, created_at')
      .eq('guild_id', id)
      .order('created_at', { ascending: false })
      .limit(MAX);

    if (error) {
      console.error('transcripts list', error.message);
      return NextResponse.json({ error: 'No se pudieron cargar los transcripts' }, { status: 500 });
    }

    const transcripts: TranscriptRow[] = (data || []).map((r) => {
      const channelId = String(r.channel_id);
      return {
        id: Number(r.id),
        channelId,
        channelName: String(r.channel_name || ''),
        title: String(r.title || r.channel_name || 'Transcript'),
        url: publicUrl(id, channelId, String(r.url || '')),
        messageCount: Number(r.message_count) || 0,
        participantCount: Number(r.participant_count) || 0,
        createdAt: r.created_at ? String(r.created_at) : null,
      };
    });

    return NextResponse.json({ transcripts, max: MAX });
  } catch (e: unknown) {
    return apiFailure(e, 'transcripts get');
  }
}

/** Borra un transcript: archivo, fila y el enlace del ticket cerrado. */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    if (!isSnowflake(id)) return NextResponse.json({ error: 'Invalid guild' }, { status: 400 });

    const access = await assertGuildAccess(id, { revalidate: true });
    if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
    const limited = writeRateLimit(access.user.id, id);
    if (limited) return limited;

    const transcriptId = Number(req.nextUrl.searchParams.get('id'));
    if (!Number.isFinite(transcriptId) || transcriptId < 1) {
      return NextResponse.json({ error: 'id requerido' }, { status: 400 });
    }

    const db = getSupabase();
    const { data, error } = await db
      .from('transcripts')
      .select('id, channel_id, full_path')
      .eq('guild_id', id)
      .eq('id', transcriptId)
      .maybeSingle();

    if (error) {
      console.error('transcript delete read', error.message);
      return NextResponse.json({ error: 'No se pudo borrar' }, { status: 500 });
    }
    if (!data) return NextResponse.json({ error: 'No existe' }, { status: 404 });

    const path = typeof data.full_path === 'string' ? data.full_path : '';
    if (path) {
      const { error: rmErr } = await db.storage.from(BUCKET).remove([path]);
      if (rmErr) console.error('transcript storage remove', rmErr.message);
    }

    const { error: delErr } = await db.from('transcripts').delete().eq('id', transcriptId).eq('guild_id', id);
    if (delErr) {
      console.error('transcript delete', delErr.message);
      return NextResponse.json({ error: 'No se pudo borrar' }, { status: 500 });
    }

    const channelId = String(data.channel_id || '');
    if (isSnowflake(channelId)) {
      await db
        .from('ticket_archives')
        .update({ transcript_url: null })
        .eq('guild_id', id)
        .eq('channel_id', channelId);
    }

    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    return apiFailure(e, 'transcripts delete');
  }
}
