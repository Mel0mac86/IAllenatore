"use client";
import { useEffect, useRef, useState } from "react";
import { fmtDay } from "@/lib/dates";

const H = 220, T = 18, B = 28;
const AXIS = "#55627a", GRID = "#e6ebf2", SERIES = "#257de0";
const num = (n: number) => n.toLocaleString("it-IT", { maximumFractionDigits: 1, useGrouping: "always" });

/** Un'unità del disegno = un pixel: i testi restano leggibili anche su telefono. */
function useWidth() {
  const ref = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(560);
  useEffect(() => {
    if (!ref.current) return;
    const o = new ResizeObserver(([e]) => setWidth(Math.max(240, Math.round(e.contentRect.width))));
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return [ref, width] as const;
}
function niceStep(range: number) {
  const raw = Math.max(range, 0.4) / 4, p = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 2.5, 5, 10].find((m) => m * p >= raw - 1e-9) ?? 10) * p;
}
const pointerX = (e: React.PointerEvent<SVGSVGElement>, width: number) => {
  const r = e.currentTarget.getBoundingClientRect();
  return ((e.clientX - r.left) / r.width) * width;
};

/** Attende i punti in ordine di data. */
export function LineChart({ points, label, unit = "kg" }: { points: { date: string; value: number }[]; label: string; unit?: string }) {
  if (points.length < 2) return <p className="py-2 text-muted">Servono almeno due valori per vedere l&apos;andamento.</p>;
  return <Line points={points} label={label} unit={unit} />;
}
function Line({ points, label, unit }: { points: { date: string; value: number }[]; label: string; unit: string }) {
  const [ref, W] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const L = 44, R = 56;
  const ts = points.map((p) => Date.parse(p.date)), vs = points.map((p) => p.value);
  const span = ts.at(-1)! - ts[0] || 1;
  const step = niceStep(Math.max(...vs) - Math.min(...vs));
  const lo = Math.floor(Math.min(...vs) / step + 1e-9) * step;
  const hi = Math.max(lo + step, Math.ceil(Math.max(...vs) / step - 1e-9) * step);
  const x = (i: number) => L + ((ts[i] - ts[0]) / span) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ticks = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
  const last = points.length - 1;
  const shown = Math.min(hover ?? last, last);
  return (
    <figure ref={ref}>
      <figcaption className="mb-1 text-sm text-muted">{label}: <span className="font-semibold text-ink">{num(vs[shown])} {unit}</span>, {fmtDay(points[shown].date)}</figcaption>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block max-w-full touch-pan-y" role="img"
        aria-label={`${label}: da ${num(vs[0])} ${unit} il ${fmtDay(points[0].date)} a ${num(vs[last])} ${unit} il ${fmtDay(points[last].date)}`}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => { const px = pointerX(e, W); setHover(points.reduce((b, _, i) => (Math.abs(x(i) - px) < Math.abs(x(b) - px) ? i : b), 0)); }}>
        {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={GRID} /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill={AXIS}>{num(v)}</text></g>)}
        {hover !== null && <line x1={x(shown)} x2={x(shown)} y1={T} y2={H - B} stroke="#93a0b4" />}
        <polyline points={points.map((_, i) => `${x(i)},${y(vs[i])}`).join(" ")} fill="none" stroke={SERIES} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(shown)} cy={y(vs[shown])} r="5" fill={SERIES} stroke="#fff" strokeWidth="2" />
        {hover === null && <text x={x(last) + 10} y={y(vs[last]) + 5} fontSize="13" fontWeight="700" fill="#0f1b2d">{num(vs[last])}</text>}
        <text x={L} y={H - 6} fontSize="12" fill={AXIS}>{fmtDay(points[0].date)}</text>
        {ts.at(-1)! > ts[0] && <text x={W - R} y={H - 6} textAnchor="end" fontSize="12" fill={AXIS}>{fmtDay(points[last].date)}</text>}
      </svg>
    </figure>
  );
}

export function WeekBars({ weeks }: { weeks: { start: string; volume: number; count: number }[] }) {
  const [ref, W] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const L = 52, R = 4;
  const step = niceStep(Math.max(...weeks.map((w) => w.volume), 1000));
  const hi = Math.ceil(Math.max(...weeks.map((w) => w.volume), 1000) / step - 1e-9) * step;
  const band = (W - L - R) / weeks.length, bar = Math.min(24, band - 4);
  const y = (v: number) => T + (1 - v / hi) * (H - T - B);
  const shown = weeks[hover ?? weeks.length - 1];
  const short = (d: string) => fmtDay(d).replace(/ \d{4}$/, "");
  return (
    <figure ref={ref}>
      <figcaption className="mb-1 text-sm text-muted">Settimana del {short(shown.start)}: <span className="font-semibold text-ink">{num(shown.volume)} kg</span>, {shown.count === 1 ? "1 allenamento" : `${shown.count} allenamenti`}</figcaption>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block max-w-full touch-pan-y" role="img" aria-label={`Volume sollevato nelle ultime ${weeks.length} settimane. ${weeks.map((w) => `${short(w.start)}: ${num(w.volume)} kg`).join("; ")}`}
        onPointerLeave={() => setHover(null)} onPointerMove={(e) => setHover(Math.min(weeks.length - 1, Math.max(0, Math.floor((pointerX(e, W) - L) / band))))}>
        {Array.from({ length: Math.round(hi / step) + 1 }, (_, i) => i * step).map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={GRID} /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill={AXIS}>{num(v)}</text></g>)}
        {weeks.map((w, i) => {
          const x = L + i * band + (band - bar) / 2, top = y(w.volume), h = H - B - top, r = Math.min(4, h);
          return h > 0 && <path key={w.start} d={`M${x},${H - B}v${-(h - r)}q0,${-r} ${r},${-r}h${bar - 2 * r}q${r},0 ${r},${r}v${h - r}z`} fill={SERIES} opacity={hover === null || hover === i ? 1 : 0.45} />;
        })}
        {weeks.map((w, i) => (weeks.length - 1 - i) % (W < 420 ? 4 : 3) === 0 && <text key={w.start} x={L + i * band + band / 2} y={H - 6} textAnchor={i === weeks.length - 1 ? "end" : "middle"} dx={i === weeks.length - 1 ? band / 2 : 0} fontSize="12" fill={AXIS}>{short(w.start)}</text>)}
      </svg>
    </figure>
  );
}

/** Andamento del carico migliore, un esercizio alla volta. */
export function ExerciseProgress({ exercises }: { exercises: { name: string; points: { date: string; kg: number }[] }[] }) {
  const [name, setName] = useState(exercises[0]?.name);
  const current = exercises.find((e) => e.name === name) ?? exercises[0];
  if (!current) return <p className="py-2 text-muted">Compare quando il cliente registra allenamenti con un carico.</p>;
  return (
    <div className="grid gap-3">
      <select className="input max-w-sm" aria-label="Esercizio" value={current.name} onChange={(e) => setName(e.target.value)}>{exercises.map((e) => <option key={e.name}>{e.name}</option>)}</select>
      <LineChart key={current.name} label="Carico migliore" points={current.points.map((p) => ({ date: p.date, value: p.kg }))} />
    </div>
  );
}
