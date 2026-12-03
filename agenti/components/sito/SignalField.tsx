"use client";

import { useEffect, useRef } from "react";

/**
 * Campo di punti dietro l'apertura. Ogni volta che un messaggio arriva o parte,
 * la demo lancia l'evento "clarillo-onda" e da quel punto parte un'onda che accende la griglia.
 */
export type Onda = { x: number; y: number; colore: "segnale" | "wa" | "ambra" };

export function lanciaOnda(el: Element | null, colore: Onda["colore"]) {
  if (!el || typeof window === "undefined") return;
  const r = el.getBoundingClientRect();
  window.dispatchEvent(
    new CustomEvent<Onda>("clarillo-onda", { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, colore } }),
  );
}

const COLORI = { segnale: [107, 147, 255], wa: [47, 209, 124], ambra: [255, 181, 71] } as const;

export default function SignalField({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const fermo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const PASSO = 26;
    let w = 0, h = 0, dpr = 1, raf = 0, visibile = true;
    const onde: { x: number; y: number; t0: number; c: readonly number[] }[] = [];

    const ridimensiona = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (fermo) disegna(0);
    };

    const disegna = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      // le onde vivono 2,4 secondi e viaggiano a 520 px/s
      for (let i = onde.length - 1; i >= 0; i--) if (t - onde[i].t0 > 2400) onde.splice(i, 1);
      for (let y = PASSO / 2; y < h; y += PASSO) {
        for (let x = PASSO / 2; x < w; x += PASSO) {
          // respiro di fondo, lento, diverso per ogni punto
          let a = 0.09 + 0.05 * Math.sin(t / 1400 + x * 0.013 + y * 0.021);
          let rgb: readonly number[] = [140, 151, 184];
          let r = 1.1;
          for (const o of onde) {
            const raggio = ((t - o.t0) / 1000) * 520;
            const d = Math.hypot(x - o.x, y - o.y);
            const k = Math.max(0, 1 - Math.abs(d - raggio) / 46) * Math.max(0, 1 - (t - o.t0) / 2400);
            if (k > 0.02) { a = Math.max(a, 0.15 + 0.8 * k); rgb = o.c; r = 1.1 + 1.4 * k; }
          }
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
      }
    };

    const ciclo = (t: number) => { if (visibile) disegna(t); raf = requestAnimationFrame(ciclo); };

    const suOnda = (e: Event) => {
      if (fermo) return;
      const { x, y, colore } = (e as CustomEvent<Onda>).detail;
      const r = canvas.getBoundingClientRect();
      onde.push({ x: x - r.left, y: y - r.top, t0: performance.now(), c: COLORI[colore] });
    };

    const io = new IntersectionObserver(([e]) => { visibile = e.isIntersecting; });
    io.observe(canvas);
    const ro = new ResizeObserver(ridimensiona);
    ro.observe(canvas);
    ridimensiona();
    window.addEventListener("clarillo-onda", suOnda);
    if (!fermo) raf = requestAnimationFrame(ciclo);

    return () => {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      window.removeEventListener("clarillo-onda", suOnda);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
