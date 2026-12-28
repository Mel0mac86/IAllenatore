"use client";
import { useEffect, useRef, useState } from "react";
import { fmtDay } from "@/lib/dates";

type Point = { date: string; weightKg: number };
const H = 220, L = 44, R = 60, T = 16, B = 28;
const kg = (n: number) => n.toLocaleString("it-IT", { maximumFractionDigits: 1 });

/** Attende i punti in ordine di data. La tabella delle misure sta accanto al grafico. */
export function WeightChart({ points }: { points: Point[] }) {
  const [hover, setHover] = useState<number | null>(null);
  // Un'unità del disegno = un pixel: i testi restano leggibili anche su telefono.
  const [W, setW] = useState(640);
  const box = useRef<HTMLElement>(null);
  const drawn = points.length >= 2;
  useEffect(() => {
    if (!box.current) return;
    const o = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    o.observe(box.current);
    return () => o.disconnect();
  }, [drawn]);
  if (!drawn) return <p className="text-muted">Servono almeno due misure per vedere l&apos;andamento.</p>;
  const ts = points.map((p) => Date.parse(p.date));
  const ws = points.map((p) => p.weightKg);
  const t0 = ts[0], span = ts.at(-1)! - t0 || 1;
  const range = Math.max(...ws) - Math.min(...ws);
  const step = [0.5, 1, 2, 5, 10, 20, 50, 100].find((s) => range / s <= 4) ?? 100;
  const lo = Math.floor(Math.min(...ws) / step) * step;
  const hi = Math.max(lo + step, Math.ceil(Math.max(...ws) / step) * step);
  const x = (i: number) => L + ((ts[i] - t0) / span) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ticks = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
  const last = points.length - 1;
  const shown = hover ?? last;
  return (
    <figure ref={box}>
      <figcaption className="mb-1 text-sm text-muted" aria-live="polite">
        Peso in kg. <span className="font-semibold text-ink">{fmtDay(points[shown].date)}: {kg(ws[shown])} kg</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" role="img"
        aria-label={`Peso da ${kg(ws[0])} kg il ${fmtDay(points[0].date)} a ${kg(ws[last])} kg il ${fmtDay(points[last].date)}`}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - rect.left) / rect.width) * W;
          setHover(points.reduce((best, _, i) => (Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best), 0));
        }}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e3e8e5" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="13" fill="#56635c">{kg(v)}</text>
          </g>
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="#8a968f" />}
        <polyline points={points.map((_, i) => `${x(i)},${y(ws[i])}`).join(" ")} fill="none" stroke="#257de0" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(shown)} cy={y(ws[shown])} r="5" fill="#257de0" stroke="#fff" strokeWidth="2" />
        {hover === null && <text x={x(last) + 10} y={y(ws[last]) + 5} fontSize="14" fontWeight="700" fill="#14201b">{kg(ws[last])}</text>}
        <text x={L} y={H - 6} fontSize="13" fill="#56635c">{fmtDay(points[0].date)}</text>
        <text x={W - R} y={H - 6} textAnchor="end" fontSize="13" fill="#56635c">{fmtDay(points[last].date)}</text>
      </svg>
    </figure>
  );
}
