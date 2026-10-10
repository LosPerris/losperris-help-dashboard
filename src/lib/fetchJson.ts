/** Safe JSON parse for fetch responses (avoids empty-body JSON.parse crashes). */
export async function fetchJson<T = unknown>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(res.ok ? 'Respuesta inválida del servidor' : `Error ${res.status}: ${text.slice(0, 120)}`);
    }
  }
  if (!res.ok) {
    const err =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Error ${res.status}`;
    throw new Error(err);
  }
  return data as T;
}
