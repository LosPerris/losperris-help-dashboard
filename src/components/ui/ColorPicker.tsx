'use client';

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { COLOR_PRESETS, normalizeHex } from '@/lib/guildConfig';
import { inputClass } from './inputs';

type Hsv = { h: number; s: number; v: number };

function hexToHsv(hex: string): Hsv {
  const raw = hex.replace('#', '');
  const r = parseInt(raw.slice(0, 2), 16) / 255;
  const g = parseInt(raw.slice(2, 4), 16) / 255;
  const b = parseInt(raw.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** Selector de color propio (sin picker nativo del navegador). */
export function ColorPicker({
  value,
  onChange,
  fallback = '#ff6b00',
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  fallback?: string;
  disabled?: boolean;
}) {
  const hex = normalizeHex(value, fallback);
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState(() => hexToHsv(hex));
  const [draftHex, setDraftHex] = useState(hex);
  const root = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const svRef = useRef<HTMLDivElement>(null);
  const [panelPos, setPanelPos] = useState<{ top: number; left: number } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const next = normalizeHex(value, fallback);
    setDraftHex(next);
    setHsv(hexToHsv(next));
  }, [value, fallback]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useLayoutEffect(() => {
    if (!open) {
      setPanelPos(null);
      return;
    }
    function place() {
      const el = root.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const width = 260;
      const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8);
      setPanelPos({ top: r.bottom + 6, left });
    }
    place();
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        place();
      });
    };
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      const t = e.target as Node;
      if (root.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  function commitHsv(next: Hsv) {
    setHsv(next);
    const out = hsvToHex(next.h, next.s, next.v);
    setDraftHex(out);
    onChange(out);
  }

  function commitHex(raw: string) {
    const n = normalizeHex(raw, fallback);
    setHsv(hexToHsv(n));
    setDraftHex(n);
    onChange(n);
  }

  function onHexInput(raw: string) {
    let v = raw.trim();
    if (v && !v.startsWith('#')) v = `#${v}`;
    v = v.slice(0, 7);
    setDraftHex(v);
    if (/^#[0-9a-fA-F]{6}$/.test(v)) commitHex(v);
  }

  function pickSv(clientX: number, clientY: number) {
    const el = svRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const v = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
    commitHsv({ ...hsv, s, v });
  }

  function onSvPointer(e: ReactPointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pickSv(e.clientX, e.clientY);
  }

  const hueColor = hsvToHex(hsv.h, 1, 1);

  return (
    <div className={`relative space-y-1.5 ${disabled ? 'opacity-40' : ''}`} ref={root}>
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
          className="relative w-12 shrink-0 overflow-hidden rounded-[var(--lp-radius)] border border-[var(--lp-border-strong)] shadow-inner"
          style={{ background: hex }}
          title="Elegir color"
          aria-expanded={open}
        />
        <input
          className={`${inputClass} min-w-0 flex-1 font-mono uppercase disabled:cursor-not-allowed`}
          disabled={disabled}
          value={draftHex}
          maxLength={7}
          onChange={(e) => onHexInput(e.target.value)}
          placeholder={fallback}
          aria-label="Color hexadecimal"
        />
      </div>

      {open &&
        mounted &&
        panelPos &&
        createPortal(
          <div
            ref={panelRef}
            className="lp-enter-soft w-[260px] space-y-3 rounded-[var(--lp-radius-lg)] border border-[var(--lp-border-strong)] bg-[var(--lp-panel)] p-3 shadow-2xl shadow-black/80"
            style={{ position: 'fixed', top: panelPos.top, left: panelPos.left, zIndex: 80 }}
          >
            <div
              ref={svRef}
              className="relative h-36 w-full cursor-crosshair touch-none rounded-lg"
              style={{
                background: `
                linear-gradient(to top, #000, transparent),
                linear-gradient(to right, #fff, ${hueColor})
              `,
              }}
              onPointerDown={onSvPointer}
              onPointerMove={(e) => {
                if (e.buttons === 1) pickSv(e.clientX, e.clientY);
              }}
            >
              <span
                className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
                style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hex }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-medium tracking-wide text-[var(--lp-muted)] uppercase">Tono</label>
              <input
                type="range"
                min={0}
                max={360}
                value={Math.round(hsv.h)}
                onChange={(e) => commitHsv({ ...hsv, h: Number(e.target.value) })}
                className="lp-hue-range h-2.5 w-full cursor-pointer appearance-none rounded-full"
                style={{
                  background:
                    'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                }}
              />
            </div>

            <div className="flex items-center gap-2">
              <span
                className="h-8 w-8 shrink-0 rounded-md border border-[var(--lp-border-strong)]"
                style={{ background: hex }}
              />
              <input
                className={`${inputClass} min-w-0 flex-1 font-mono uppercase`}
                value={draftHex}
                maxLength={7}
                onChange={(e) => onHexInput(e.target.value)}
                aria-label="Color hexadecimal"
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-medium tracking-wide text-[var(--lp-muted)] uppercase">Presets</div>
              <div className="grid grid-cols-6 gap-1.5">
                {COLOR_PRESETS.map((c) => {
                  const active = normalizeHex(c, fallback) === hex;
                  return (
                    <button
                      key={c}
                      type="button"
                      title={c}
                      onClick={() => commitHex(c)}
                      className={`h-7 rounded-md border transition ${
                        active
                          ? 'border-white ring-1 ring-[var(--lp-accent)]'
                          : 'border-[var(--lp-border)] hover:border-[var(--lp-border-strong)]'
                      }`}
                      style={{ background: c }}
                    />
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
      <p className="text-[11px] text-[var(--lp-muted)]">Pulsa el cuadro o escribe un hex.</p>
    </div>
  );
}
