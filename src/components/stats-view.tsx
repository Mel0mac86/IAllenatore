import { fmtDay } from "@/lib/dates";
import type { Stats } from "@/lib/stats";
import { ExerciseProgress, LineChart, WeekBars } from "./charts";
import { Empty, Kpi } from "./ui";

const it = (n: number) => n.toLocaleString("it-IT", { useGrouping: "always" });

/** Le stesse statistiche per trainer e cliente. */
export function StatsView({ stats: s, planned, weight }: { stats: Stats; planned: number | null; weight: { date: string; weightKg: number }[] }) {
  const last = weight.at(-1), diff = last ? Math.round((last.weightKg - weight[0].weightKg) * 10) / 10 : 0;
  return (
    <>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Kpi label="Questa settimana" value={planned ? `${s.thisWeek} su ${planned}` : s.thisWeek} note={planned && s.thisWeek >= planned ? "Obiettivo raggiunto" : "allenamenti"} good={!!planned && s.thisWeek >= planned} />
        <Kpi label="Settimane di fila" value={s.streak} note={s.last ? `Ultimo: ${fmtDay(s.last)}` : "Ancora nessun allenamento"} />
        <Kpi label="Volume, 30 giorni" value={`${it(s.volume30)} kg`} note={s.volumeChange === null ? `${s.count30} allenamenti` : `${s.volumeChange > 0 ? "+" : ""}${s.volumeChange}% sui 30 prima`} good={(s.volumeChange ?? 0) > 0} />
        <Kpi label="Fatica media, 30 giorni" value={s.effort30 === null ? "Non indicata" : `${it(s.effort30)} / 10`} note={last ? `Peso ${it(last.weightKg)} kg${diff ? ` (${diff > 0 ? "+" : ""}${it(diff)})` : ""}` : undefined} />
      </dl>
      <div className="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        <section className="card grid content-start gap-3"><h2>Volume per settimana</h2><WeekBars weeks={s.weeks} /></section>
        <section className="card grid content-start gap-3"><h2>Peso corporeo</h2><LineChart label="Peso" points={weight.map((m) => ({ date: m.date, value: m.weightKg }))} /></section>
        <section className="card grid content-start gap-3"><h2>Progressione dei carichi</h2><ExerciseProgress exercises={s.exercises} /></section>
        <section className="card"><h2>Record personali</h2>
          {s.exercises.length ? (
            <table className="mt-2 w-full text-left tabular-nums"><thead className="text-sm text-muted"><tr><th className="py-1.5 font-medium">Esercizio</th><th className="text-right font-medium">Record</th><th className="text-right font-medium">Dall&apos;inizio</th></tr></thead>
              <tbody className="rows">{s.exercises.slice(0, 7).map((e) => <tr key={e.name}><td className="py-2 pr-3 font-medium">{e.name}</td><td className="text-right whitespace-nowrap" title={fmtDay(e.best.date)}>{it(e.best.kg)} kg × {e.best.reps}</td><td className={`pl-3 text-right whitespace-nowrap ${e.gain > 0 ? "font-semibold text-green" : "text-muted"}`}>{e.gain > 0 ? "+" : ""}{it(e.gain)} kg</td></tr>)}</tbody></table>
          ) : <Empty>I record compaiono con i primi allenamenti registrati.</Empty>}
        </section>
      </div>
    </>
  );
}
