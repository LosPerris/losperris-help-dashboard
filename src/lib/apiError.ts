import { NextResponse } from 'next/server';
import { DiscordApiError } from './discord';

export function apiFailure(e: unknown, label: string) {
  const status = e instanceof DiscordApiError ? e.status : 500;
  const publicStatus = status === 401 || status === 429 ? status : 500;
  console.error(label, publicStatus);
  const error =
    publicStatus === 401 ? 'Unauthorized' : publicStatus === 429 ? 'Too many requests' : 'Request failed';
  return NextResponse.json({ error }, { status: publicStatus });
}

export function dbFailure(label: string) {
  console.error(label);
  return NextResponse.json({ error: 'Request failed' }, { status: 500 });
}
