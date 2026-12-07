import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandLockup } from '@/components/Brand';

export const metadata: Metadata = {
  title: 'Privacidad y términos — LosPerris Help',
  description: 'Política de privacidad y términos de uso del bot y del panel LosPerris Help.',
};

const UPDATED = '7 de diciembre de 2026';

export default function LegalPage() {
  return (
    <div className="min-h-dvh bg-[var(--lp-bg)] text-[var(--lp-text)]">
      <header className="border-b border-[var(--lp-border)]">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5">
          <BrandLockup href="/" />
          <Link href="/" className="text-sm text-[var(--lp-muted)] hover:text-[var(--lp-text)]">
            Volver
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10 md:py-14">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--lp-accent)] uppercase">Legal</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Privacidad y términos</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--lp-muted)]">
          Aplica al bot de Discord LosPerris Help y a este panel. Actualizado el {UPDATED}.
        </p>

        <article id="privacidad" className="mt-10 space-y-4 border-t border-[var(--lp-border)] pt-8">
          <h2 className="text-xl font-semibold">Política de privacidad</h2>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">
            El panel entra con Discord usando los permisos de identificarte y ver los servidores donde puedes
            administrar. Guardamos el identificador, el nombre y el avatar de esa sesión, y la lista de servidores
            necesaria para mostrar el panel. No pedimos ni guardamos tu contraseña de Discord.
          </p>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">
            En cada servidor se guarda la configuración que elijas: idioma, moderación, advertencias, anti-spam,
            tickets, verificación, voz y textos de los avisos. El bot también guarda lo que esas funciones producen:
            advertencias, acciones de moderación y, al cerrar un ticket, un transcript en HTML con los mensajes de ese
            canal (autores, texto y, si está activado, las imágenes dentro del archivo).
          </p>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">
            El transcript se puede abrir con su enlace sin iniciar sesión. Quien tenga el enlace puede verlo. Se
            conservan los últimos diez de cada servidor. Un administrador puede borrar uno desde el panel.
          </p>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">
            La sesión del panel vive en una cookie. Al salir, se borra. Los datos del servidor se quedan mientras el
            bot esté en ese servidor y la configuración no se elimine. Para pedir un borrado o una duda, escribe desde{' '}
            <a href="https://www.losperris.dev/" className="text-[var(--lp-accent)] underline underline-offset-2">
              losperris.dev
            </a>
            .
          </p>
        </article>

        <article id="terminos" className="mt-10 scroll-mt-8 space-y-4 border-t border-[var(--lp-border)] pt-8">
          <h2 className="text-xl font-semibold">Términos de uso</h2>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">
            LosPerris Help es un bot privado y su panel es de uso cerrado. Entrar exige una cuenta de Discord y
            permisos de administración en un servidor donde el bot ya está. No hay invitación pública.
          </p>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">
            Quien configura un servidor es responsable de lo que publica el bot allí: avisos de moderación, paneles de
            tickets, transcripts y mensajes a miembros. Hay que cumplir las condiciones de Discord y la ley aplicable.
            No uses el bot para acosar, suplantar o guardar datos de menores de forma indebida.
          </p>
          <p className="text-sm leading-relaxed text-[var(--lp-muted)]">
            El servicio se ofrece tal cual, en pruebas. Puede cambiar, fallar o dejar de estar disponible sin aviso. El
            código y el diseño son de LosPerris; verlos no da derecho a copiarlos ni a montar otro producto con ellos.
          </p>
        </article>
      </main>
    </div>
  );
}
