'use client';

import { useSearchParams } from 'next/navigation';

export function LoginError() {
  const error = useSearchParams().get('error');
  if (!error) return null;
  return (
    <p className="mt-5 max-w-md rounded-[var(--lp-radius)] border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-200">
      No se pudo completar la conexión: {error}
    </p>
  );
}
