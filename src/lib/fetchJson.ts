/** Safe JSON parse for fetch responses (avoids empty-body JSON.parse crashes). */
export async function fetchJson<T = any>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const text = await res.text();
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(res.ok ? 'Respuesta inválida del servidor' : `Error ${res.status}: ${text.slice(0, 120)}`);
    }
  }
  if (!res.ok) {
    throw new Error(data?.error || `Error ${res.status}`);
  }
  return data as T;
}
