'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@/components/I18nProvider';

const STORAGE_KEY = 'lp-snow';

type Flake = { x: number; y: number; r: number; s: number; vx: number; a: number };

function makeFlake(w: number, h: number, anywhere: boolean): Flake {
  return {
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : -8 - Math.random() * h * 0.25,
    r: 0.4 + Math.random() * 2.8,
    s: 0.2 + Math.random() * 1.8,
    vx: (Math.random() - 0.5) * 0.8,
    a: 0.25 + Math.random() * 0.6,
  };
}

function SnowCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let flakes: Flake[] = [];
    let raf = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.floor(window.innerWidth * dpr);
      canvas!.height = Math.floor(window.innerHeight * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = 40 + Math.floor(Math.random() * 90);
      flakes = Array.from({ length: count }, () => makeFlake(window.innerWidth, window.innerHeight, true));
    }

    function draw() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx!.clearRect(0, 0, w, h);
      for (const f of flakes) {
        if (Math.random() < 0.02) f.vx += (Math.random() - 0.5) * 0.35;
        f.vx *= 0.99;
        f.y += f.s;
        f.x += f.vx;
        if (f.y > h + 6) Object.assign(f, makeFlake(w, h, false));
        if (f.x > w + 4) f.x = -4;
        if (f.x < -4) f.x = w + 4;
        ctx!.beginPath();
        ctx!.fillStyle = `rgba(251, 239, 227, ${f.a})`;
        ctx!.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx!.fill();
      }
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
  const t = useT();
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
        title={on ? t('snow.on') : t('snow.label')}
        className={`fixed bottom-4 left-4 z-[80] inline-flex h-10 w-10 items-center justify-center rounded-full border text-sm shadow-[var(--lp-float)] transition md:left-auto md:right-4 ${
          on
            ? 'border-[var(--lp-accent)] bg-[var(--lp-accent)] text-[var(--lp-accent-ink)]'
            : 'border-[var(--lp-border-strong)] bg-[var(--lp-bg-card)] text-[var(--lp-text)] hover:border-[var(--lp-accent)]'
        }`}
      >
        <span aria-hidden>❄</span>
        <span className="sr-only">{on ? t('snow.on') : t('snow.off')}</span>
      </button>
    </>
  );
}
