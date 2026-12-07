import { Suspense } from 'react';
import { TopNav } from '@/components/TopNav';
import { BrandMark } from '@/components/Brand';
import { LoginError } from '@/components/LoginError';

const PREVIEW = [
  { title: 'Moderación', text: 'Baneos, kicks, timeouts y el canal donde se anuncian.' },
  { title: 'Advertencias', text: 'Avisos, auto-ban y el umbral antes de sancionar.' },
  { title: 'Mensajes', text: 'Embeds, colores, plantillas y el texto de cada acción.' },
  { title: 'Tickets', text: 'Paneles, categorías y quién puede atenderlos.' },
];

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <TopNav showMarketingLinks={false} />
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 py-12 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:py-16">
        <section className="lp-enter">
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

          <Suspense fallback={null}>
            <LoginError />
          </Suspense>

          <a href="/api/auth/login" className="lp-btn-primary mt-7 px-6 py-3">
            Entrar con Discord
          </a>
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-[var(--lp-muted)]">
            Discord pide identificarte y ver tus servidores. No hay invitación pública.{' '}
            <a href="/legal" className="text-[var(--lp-accent)] underline underline-offset-2">
              Privacidad y términos
            </a>
            .
          </p>
        </section>

        <section
          aria-hidden
          className="lp-enter overflow-hidden lp-float rounded-[var(--lp-radius-lg)] [animation-delay:80ms]"
        >
          <div className="flex min-h-[420px]">
            <div className="hidden w-[196px] shrink-0 flex-col border-r border-[var(--lp-border)] bg-[var(--lp-bg-elevated)] p-3.5 sm:flex">
              <div className="px-1.5 pt-1 text-[13px] font-semibold text-white">
                LosPerris <span className="text-[var(--lp-accent)]">Help</span>
              </div>
              <div className="mt-3 rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-sunken)] px-2.5 py-2 text-xs text-[var(--lp-muted)]">
                Tu servidor
              </div>
              <div className="mt-4 space-y-0.5 text-[13px]">
                <div className="rounded-[var(--lp-radius)] bg-[var(--lp-nav-active)] px-2.5 py-2 font-medium text-[var(--lp-accent)]">
                  Inicio
                </div>
                {['Ajustes', 'Moderación', 'Advertencias', 'Personalización', 'Tickets'].map((item) => (
                  <div key={item} className="px-2.5 py-2 text-[var(--lp-muted)]">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex h-12 items-center border-b border-[var(--lp-border)] px-4">
                <span className="mr-2 h-1.5 w-1.5 rounded-full bg-[var(--lp-accent)]" />
                <span className="text-sm font-medium text-white">Inicio</span>
              </div>
              <div className="space-y-2.5 p-4">
                {PREVIEW.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-[var(--lp-radius)] border border-[var(--lp-border)] bg-[var(--lp-bg-elevated)] px-3.5 py-3"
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
