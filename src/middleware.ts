import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE = 'lospherris_dashboard';
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 60;
const hits = new Map<string, { n: number; reset: number }>();

function prune(now: number) {
  if (hits.size < 2000) return;
  for (const [key, bucket] of hits) {
    if (now > bucket.reset) hits.delete(key);
  }
}

export function middleware(req: NextRequest) {
  const cookie = req.cookies.get(SESSION_COOKIE)?.value ?? '';

  if (req.nextUrl.pathname === '/') {
    return cookie && !req.nextUrl.searchParams.has('error')
      ? NextResponse.redirect(new URL('/dashboard', req.url)) : NextResponse.next();
  }

  const now = Date.now();
  prune(now);
  const key = cookie.slice(0, 48) || req.headers.get('x-forwarded-for') || 'anon';
  const bucket = hits.get(key);

  if (!bucket || now > bucket.reset) {
    hits.set(key, { n: 1, reset: now + WINDOW_MS });
    return NextResponse.next();
  }

  bucket.n += 1;
  if (bucket.n > MAX_REQUESTS) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/api/guilds/:path*'],
};
