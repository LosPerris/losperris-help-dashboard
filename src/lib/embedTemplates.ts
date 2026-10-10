import { normalizeHex } from '@/lib/guildConfig';

export const MAX_EMBED_TEMPLATES = 25;

export type EmbedTemplate = {
  id: string;
  name: string;
  title?: string;
  description?: string;
  color?: string;
  footer?: string;
  thumbnail?: string;
  image?: string;
  fields?: { name: string; value: string; inline?: boolean }[];
  updatedAt: string;
};

export function parseTemplates(raw: unknown): EmbedTemplate[] {
  if (!raw) return [];
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as EmbedTemplate[];
    } catch {
      return [];
    }
  }
  if (Array.isArray(raw)) return raw as EmbedTemplate[];
  return [];
}

function isHttpUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeTemplate(raw: unknown, index: number): EmbedTemplate | { error: string } {
  if (!raw || typeof raw !== 'object') return { error: `Plantilla ${index + 1}: formato inválido` };
  const t = raw as Record<string, unknown>;

  const id = String(t.id || '').trim();
  if (!id || id.length > 64) return { error: `Plantilla ${index + 1}: id inválido` };

  const name = String(t.name || '').trim().slice(0, 100);
  if (!name) return { error: `Plantilla ${index + 1}: nombre requerido` };

  const title = t.title != null ? String(t.title).slice(0, 256) : '';
  const description = t.description != null ? String(t.description).slice(0, 4096) : '';
  const footer = t.footer != null ? String(t.footer).slice(0, 2048) : '';
  const color = normalizeHex(String(t.color || ''), '#ff6b00');

  const thumbnail = t.thumbnail != null ? String(t.thumbnail).trim().slice(0, 2048) : '';
  const image = t.image != null ? String(t.image).trim().slice(0, 2048) : '';
  if (thumbnail && !isHttpUrl(thumbnail)) return { error: `"${name}": thumbnail debe ser URL http(s)` };
  if (image && !isHttpUrl(image)) return { error: `"${name}": image debe ser URL http(s)` };

  let fields: EmbedTemplate['fields'] = [];
  if (t.fields != null) {
    if (!Array.isArray(t.fields)) return { error: `"${name}": fields inválidos` };
    if (t.fields.length > 25) return { error: `"${name}": máximo 25 fields` };
    fields = t.fields.map((f) => {
      const row = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>;
      return {
        name: String(row.name || `\u200b`).slice(0, 256),
        value: String(row.value || `\u200b`).slice(0, 1024),
        inline: Boolean(row.inline),
      };
    });
  }

  const updatedAt =
    typeof t.updatedAt === 'string' && t.updatedAt ? t.updatedAt : new Date().toISOString();

  return {
    id,
    name,
    title,
    description,
    color,
    footer,
    thumbnail: thumbnail || undefined,
    image: image || undefined,
    fields,
    updatedAt,
  };
}
