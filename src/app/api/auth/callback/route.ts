import { NextRequest, NextResponse } from 'next/server';
import { getSession, safeEqual } from '@/lib/session';

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const origin = req.nextUrl.origin;

  const session = await getSession();
  const expected = session.oauthState;
  delete session.oauthState;

  if (!code || !state || !expected || !safeEqual(state, expected)) {
    await session.save();
    return NextResponse.redirect(`${origin}/?error=state`);
  }

  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  const redirectUri = process.env.DISCORD_REDIRECT_URI || `${origin}/api/auth/callback`;

  if (!clientId || !clientSecret) {
    await session.save();
    return NextResponse.redirect(`${origin}/?error=oauth_not_configured`);
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  });

  const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!tokenRes.ok) {
    console.error('Discord token exchange failed', tokenRes.status);
    await session.save();
    return NextResponse.redirect(`${origin}/?error=token_exchange`);
  }

  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token as string | undefined;
  const refreshToken = tokenData.refresh_token as string | undefined;
  const expiresIn = Number(tokenData.expires_in);
  if (!accessToken || !refreshToken || !Number.isFinite(expiresIn)) {
    await session.save();
    return NextResponse.redirect(`${origin}/?error=token_exchange`);
  }

  const userRes = await fetch('https://discord.com/api/users/@me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!userRes.ok) {
    console.error('Discord user fetch failed', userRes.status);
    await session.save();
    return NextResponse.redirect(`${origin}/?error=user_fetch`);
  }

  const user = await userRes.json();
  session.user = {
    id: user.id,
    username: user.username,
    discriminator: user.discriminator || '0',
    avatar: user.avatar,
    accessToken,
    refreshToken,
    accessTokenExpiresAt: Date.now() + expiresIn * 1000,
  };
  session.guildAccess = {};
  await session.save();

  return NextResponse.redirect(`${origin}/dashboard`);
}
