import { NextResponse } from 'next/server';
import { getSession, randomState } from '@/lib/session';

export async function GET() {
  const clientId = process.env.DISCORD_CLIENT_ID;
  const redirectUri = process.env.DISCORD_REDIRECT_URI || 'http://localhost:3000/api/auth/callback';
  if (!clientId) {
    return NextResponse.json({ error: 'Request failed' }, { status: 500 });
  }

  const state = randomState();
  const session = await getSession();
  session.oauthState = state;
  await session.save();

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'identify guilds',
    state,
  });

  return NextResponse.redirect(`https://discord.com/api/oauth2/authorize?${params}`);
}
