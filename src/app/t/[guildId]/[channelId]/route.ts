import { NextRequest, NextResponse } from 'next/server';
import { isSnowflake } from '@/lib/snowflake';

const BUCKET = 'ticket-transcripts';

type Ctx = { params: Promise<{ guildId: string; channelId: string }> };

function storagePublicUrl(guildId: string, channelId: string) {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
  if (!base) return null;
  return `${base}/storage/v1/object/public/${BUCKET}/${guildId}/${channelId}.html`;
}

/**
 * Enlace público del transcript (sin login).
 * https://helpbot.losperris.dev/t/{guildId}/{channelId}
 * Sirve el HTML desde Supabase Storage manteniendo el dominio del dashboard.
 */
export async function GET(_req: NextRequest, ctx: Ctx) {
  const { guildId, channelId } = await ctx.params;
  if (!isSnowflake(guildId) || !isSnowflake(channelId)) {
    return new NextResponse('Transcript no encontrado', { status: 404 });
  }

  const origin = storagePublicUrl(guildId, channelId);
  if (!origin) {
    return new NextResponse('Storage no configurado', { status: 500 });
  }

  try {
    const upstream = await fetch(origin, {
      // HTML público; no cachear demasiado agresivo por si se regenera el mismo canal
      next: { revalidate: 60 },
      headers: { Accept: 'text/html' },
    });

    if (!upstream.ok) {
      return new NextResponse('Transcript no encontrado', { status: 404 });
    }

    const html = await upstream.text();
    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=60, s-maxage=60',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (e) {
    console.error('transcript proxy', e);
    return new NextResponse('Error al cargar el transcript', { status: 502 });
  }
}
