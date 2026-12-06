import { NextRequest, NextResponse } from 'next/server';

type Ctx = { params: Promise<{ guildId: string; channelId: string }> };

/** Compat: /t/... → /transcripts/... */
export async function GET(req: NextRequest, ctx: Ctx) {
  const { guildId, channelId } = await ctx.params;
  const url = new URL(req.url);
  url.pathname = `/transcripts/${guildId}/${channelId}`;
  return NextResponse.redirect(url, 308);
}
