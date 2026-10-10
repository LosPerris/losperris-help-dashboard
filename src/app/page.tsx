import Link from 'next/link';
import { getSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import { TopNav } from '@/components/TopNav';
import { BrandMark } from '@/components/Brand';

const PREVIEW = [
  { title: 'Moderación', text: 'Baneos, kicks, timeouts y el canal donde se anuncian.' },
  { title: 'Advertencias', text: 'Avisos, auto-ban y el umbral antes de sancionar.' },
  { title: 'Mensajes', text: 'Embeds, colores, plantillas y el texto de cada acción.' },
  { title: 'Tickets', text: 'Paneles, categorías y quién puede atenderlos.' },
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (session.user?.refreshToken) redirect('/dashboard');
  if (session.user) await session.destroy();

  const params = await searchParams;
  const error = params.error;

  return (
    <div className="flex min-h-dvh flex-col">
      <TopNav showMarketingLinks={false} />
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 py-12 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:py-16">
        <section>
          <BrandMark size={44} />
          <h1 className="mt-6 text-4xl leading-[1.05] font-semibold tracking-tight text-white md:text-5xl">
            Panel de
            <br />
            <span className="text-[var(--lp-accent)]">LosPerris Help</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--lp-muted)] md:text-base">
            Moderación, mensajes, tickets y el resto de módulos del bot, en un solo sitio. El panel
            es de uso cerrado y está en pruebas: entra si ya administras un servidor donde el bot
            está.
          </p>

          {error && (
            <p className="mt-5 max-w-md rounded-[var(--lp-radius)] border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-200">
              No se pudo completar la conexión: {error}
            </p>
          )}

          <Link href="/api/auth/login" className="lp-btn-primary mt-7 px-6 py-3">
            Entrar con Discord
          </Link>
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-zinc-500">
            Discord pide identificarte y ver tus servidores. No hay invitación pública.
          </p>
        </section>

        <section
          aria-hidden
          className="overflow-hidden rounded-[var(--lp-radius-lg)] border border-white/[0.06] bg-[var(--lp-bg-card)]"
        >
          <div className="flex min-h-[420px]">
            <div className="hidden w-[196px] shrink-0 flex-col border-r border-white/[0.04] bg-[#050505] p-3.5 sm:flex">
              <div className="px-1.5 pt-1 text-[13px] font-semibold text-white">
                LosPerris <span className="text-[var(--lp-accent)]">Help</span>
              </div>
              <div className="mt-3 rounded-[var(--lp-radius)] border border-white/[0.05] bg-[#050505] px-2.5 py-2 text-xs text-zinc-500">
                Tu servidor
              </div>
              <div className="mt-4 space-y-0.5 text-[13px]">
                <div className="rounded-[var(--lp-radius)] bg-[var(--lp-nav-active)] px-2.5 py-2 font-medium text-[var(--lp-accent)]">
                  Inicio
                </div>
                {['Ajustes', 'Moderación', 'Advertencias', 'Personalización', 'Tickets'].map((item) => (
                  <div key={item} className="px-2.5 py-2 text-zinc-400">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex h-12 items-center border-b border-white/[0.04] px-4">
                <span className="mr-2 h-1.5 w-1.5 rounded-full bg-[var(--lp-accent)]" />
                <span className="text-sm font-medium text-white">Inicio</span>
              </div>
              <div className="space-y-2.5 p-4">
                {PREVIEW.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-[var(--lp-radius)] border border-white/[0.05] bg-[#050505] px-3.5 py-3"
                  >
                    <div className="flex items-center gap-2 text-sm font-medium text-white">
                      <span className="h-px w-2.5 bg-[var(--lp-accent)]" />
                      {item.title}
                    </div>
                    <p className="mt-1 pl-[18px] text-xs leading-relaxed text-[var(--lp-muted)]">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
