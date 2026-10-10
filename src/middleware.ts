import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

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
  if (!req.nextUrl.pathname.startsWith('/api/guilds')) return NextResponse.next();

  const now = Date.now();
  prune(now);
  const cookie = req.cookies.get('lospherris_dashboard')?.value ?? '';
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
  matcher: ['/api/guilds/:path*'],
};
