import { platesFor } from "@/lib/plates";

const LOOK: Record<number, [height: number, width: number, color: string]> = {
  25: [84, 13, "#c22d25"], 20: [84, 11, "#2f6fe4"], 15: [74, 10, "#f0b400"], 10: [62, 9, "#1f8a4c"],
  5: [46, 8, "#eef1f5"], 2.5: [36, 6, "#c22d25"], 1.25: [28, 5, "#93a0b4"],
};
const num = (n: number) => n.toLocaleString("it-IT");

export function platesText(kg: number) {
  const { plates, rest, belowBar } = platesFor(kg);
  if (belowBar) return "Meno del bilanciere da 20 kg";
  if (!plates.length) return rest ? `Solo bilanciere, mancano ${num(rest)} kg per lato` : "Solo bilanciere, 20 kg";
  return `Per lato: ${plates.map(num).join(" + ")} kg${rest ? `, mancano ${num(rest)} kg` : ""}`;
}

/** Il bilanciere caricato, con i colori standard dei dischi. */
export function Barbell({ kg, className = "" }: { kg: number; className?: string }) {
  const { plates } = platesFor(kg);
  const xs: number[] = [];
  let edge = 206;
  for (const p of plates) { xs.push(edge); edge += LOOK[p][1] + 2; }
  const end = Math.max(272, edge + 8);
  const plate = (p: number, x: number, k: string) => {
    const [h, w, c] = LOOK[p];
    return <rect key={k} x={x} y={50 - h / 2} width={w} height={h} rx={2} fill={c} stroke={p === 5 ? "#7b889d" : "none"} />;
  };
  return (
    <svg viewBox={`${300 - end} 0 ${2 * end - 300} 100`} className={className} role="img" aria-label={`Bilanciere da ${num(kg)} kg. ${platesText(kg)}`}>
        <rect x={300 - end} y={47} width={2 * end - 300} height={6} rx={2} fill="#93a0b4" />
        <rect x={200} y={42} width={4} height={16} fill="#7b889d" /><rect x={96} y={42} width={4} height={16} fill="#7b889d" />
        {plates.map((p, i) => plate(p, xs[i], `r${i}`))}
        {plates.map((p, i) => plate(p, 300 - xs[i] - LOOK[p][1], `l${i}`))}
    </svg>
  );
}
