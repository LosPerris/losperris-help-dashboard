'use client';

import { useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'lp-snow';

type Flake = { x: number; y: number; r: number; s: number; d: number; a: number };

function SnowCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let flakes: Flake[] = [];
    let frame = 0;
    let raf = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.floor(window.innerWidth * dpr);
      canvas!.height = Math.floor(window.innerHeight * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(140, Math.round(window.innerWidth / 12));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 0.6 + Math.random() * 2.2,
        s: 0.35 + Math.random() * 1.1,
        d: (Math.random() - 0.5) * 0.6,
        a: 0.35 + Math.random() * 0.5,
      }));
    }

    function draw() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx!.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s;
        f.x += Math.sin(frame * 0.008 + f.y * 0.01) * 0.35 + f.d * 0.15;
        if (f.y > h + 4) {
          f.y = -4;
          f.x = Math.random() * w;
        }
        if (f.x > w + 4) f.x = -4;
        if (f.x < -4) f.x = w + 4;
        ctx!.beginPath();
        ctx!.fillStyle = `rgba(251, 239, 227, ${f.a})`;
        ctx!.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx!.fill();
      }
      frame += 1;
      raf = requestAnimationFrame(draw);
    }

    function onVis() {
      if (document.hidden) cancelAnimationFrame(raf);
      else raf = requestAnimationFrame(draw);
    }

    resize();
    raf = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[70] h-dvh w-screen"
    />
  );
}

/** Efecto de temporada. El estado vive solo en este navegador. */
export function Snowfall() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    setOn(window.localStorage.getItem(STORAGE_KEY) === '1');
  }, []);

  function toggle() {
    setOn((prev) => {
      const next = !prev;
      window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      return next;
    });
  }

  return (
    <>
      {on ? <SnowCanvas /> : null}
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        title={on ? 'Quitar la nieve' : 'Nieve'}
        className={`fixed right-4 bottom-4 z-[80] inline-flex h-10 w-10 items-center justify-center rounded-full border text-sm shadow-[var(--lp-float)] transition ${
          on
            ? 'border-[var(--lp-accent)] bg-[var(--lp-accent)] text-[var(--lp-accent-ink)]'
            : 'border-[var(--lp-border-strong)] bg-[var(--lp-bg-card)] text-[var(--lp-text)] hover:border-[var(--lp-accent)]'
        }`}
      >
        <span aria-hidden>❄</span>
        <span className="sr-only">{on ? 'Quitar la nieve' : 'Activar la nieve'}</span>
      </button>
    </>
  );
}
