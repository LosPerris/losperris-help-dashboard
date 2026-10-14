import { NextRequest, NextResponse } from 'next/server';
import { assertGuildAccess } from '@/lib/permissions';
import { writeRateLimit } from '@/lib/rateLimit';
import { getGuildSettings, patchGuildSettings } from '@/lib/supabase';
import { apiFailure } from '@/lib/apiError';
import { jsonPrivate } from '@/lib/httpCache';
import {
  MAX_EMBED_TEMPLATES,
  parseTemplates,
  sanitizeTemplate,
  type EmbedTemplate,
} from '@/lib/embedTemplates';

export type { EmbedTemplate };

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const settings = await getGuildSettings(id);
  return jsonPrivate({ templates: parseTemplates(settings.embed_templates) }, 30);
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const access = await assertGuildAccess(id, { revalidate: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const limited = writeRateLimit(access.user.id, id);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.templates)) {
    return NextResponse.json({ error: 'Body inválido: se espera { templates: [] }' }, { status: 400 });
  }

  if (body.templates.length > MAX_EMBED_TEMPLATES) {
    return NextResponse.json(
      { error: `Máximo ${MAX_EMBED_TEMPLATES} plantillas por servidor` },
      { status: 400 }
    );
  }

  const cleaned: EmbedTemplate[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < body.templates.length; i++) {
    const result = sanitizeTemplate(body.templates[i], i);
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    if (seen.has(result.id)) {
      return NextResponse.json({ error: `Id duplicado: ${result.id}` }, { status: 400 });
    }
    seen.add(result.id);
    cleaned.push(result);
  }

  try {
    await patchGuildSettings(id, { embed_templates: JSON.stringify(cleaned) });
  } catch (e: unknown) {
    return apiFailure(e, 'embed templates put');
  }
  return NextResponse.json({ ok: true, templates: cleaned });
}
