"use client";
import { useState, useTransition } from "react";
import { saveWorkout } from "@/actions/portal";
import type { LogEntry, ProgramDay } from "@/lib/program";
import { Barbell, platesText } from "./barbell";

type SetRow = { reps: string; kg: string; done: boolean };
const toNumber = (s: string) => Number(s.replace(",", ".")) || 0;

export function WorkoutLogger({ programId, day, previous, barbell, videos }: {
  programId: string; day: ProgramDay; previous: Record<string, LogEntry["sets"]>; barbell: string[]; videos: Record<string, string>;
}) {
  const [rows, setRows] = useState<Record<string, SetRow[]>>(() => Object.fromEntries(day.exercises.map((e) => [e.id,
    Array.from({ length: e.sets }, (_, i) => {
      const last = previous[e.name]?.[i];
      const planned = /^\d+$/.test(e.reps) ? e.reps : "";
      return { reps: last ? String(last.reps) : planned, kg: String(e.loadKg ?? last?.kg ?? "").replace(".", ","), done: false };
    })])));
  const [effort, setEffort] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, start] = useTransition();
  const patch = (id: string, i: number, p: Partial<SetRow>) => setRows((r) => ({ ...r, [id]: r[id].map((x, j) => (j === i ? { ...x, ...p } : x)) }));
  const all = Object.values(rows).flat();
  const done = all.filter((r) => r.done).length;

  return (
    <div className="grid gap-4">
      {day.exercises.map((ex) => {
        const kg = toNumber(rows[ex.id].find((r) => !r.done)?.kg ?? rows[ex.id].at(-1)!.kg);
        return (
          <section key={ex.id} className="card grid gap-3">
            <div>
              <h2>{ex.name}</h2>
              <p className="text-muted">{ex.sets} serie da {ex.reps}{ex.loadKg !== null && `, ${ex.loadKg.toLocaleString("it-IT")} kg`}{ex.restSec > 0 && `, recupero ${ex.restSec} sec`}</p>
              {ex.notes && <p className="mt-1">{ex.notes}</p>}
              {videos[ex.name] && <a className="btn-text" href={videos[ex.name]} target="_blank" rel="noopener noreferrer">Guarda il video</a>}
            </div>
            {barbell.includes(ex.name) && kg > 0 && <div className="flex items-center gap-3 text-sm text-muted"><Barbell kg={kg} className="h-12 w-32 shrink-0" />{platesText(kg)}</div>}
            <ul className="grid gap-2">
              {rows[ex.id].map((r, i) => (
                <li key={i} className={`grid grid-cols-[1.5rem_1fr_1fr_auto] items-center gap-2 rounded-md ${r.done ? "bg-[#e6f2ea]" : ""}`}>
                  <span className="text-center font-bold text-muted">{i + 1}</span>
                  <label className="flex items-center gap-2 text-sm"><input className="input" inputMode="numeric" aria-label={`${ex.name}, serie ${i + 1}, ripetizioni o secondi`} value={r.reps} onChange={(e) => patch(ex.id, i, { reps: e.target.value.replace(/\D/g, "") })} />rip.</label>
                  <label className="flex items-center gap-2 text-sm"><input className="input" inputMode="decimal" aria-label={`${ex.name}, serie ${i + 1}, kg`} value={r.kg} onChange={(e) => patch(ex.id, i, { kg: e.target.value.replace(/[^\d.,]/g, "") })} />kg</label>
                  <button type="button" aria-pressed={r.done} aria-label={`${ex.name}, serie ${i + 1} fatta`} className={`min-h-11 rounded-md border px-3 font-semibold ${r.done ? "border-green bg-green text-white" : "border-[#8a968f] bg-white"}`}
                    onClick={() => patch(ex.id, i, { done: !r.done })}>Fatta</button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <section className="card grid gap-4">
        <label className="field">Quanto è stato faticoso?
          <select className="input" value={effort} onChange={(e) => setEffort(e.target.value)}>
            <option value="">Non indicato</option>
            {Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}{i === 0 ? ", facilissimo" : i === 9 ? ", massimo sforzo" : ""}</option>)}
          </select>
        </label>
        <label className="field">Note per il trainer<textarea className="input" rows={2} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      </section>
      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white px-4 py-3">
        <span className="font-semibold tabular-nums">{done} serie su {all.length}</span>
        <button className="btn" disabled={saving} onClick={() => start(async () => {
          setError("");
          const r = await saveWorkout({
            programId, dayId: day.id, effort: effort ? Number(effort) : null, notes,
            entries: day.exercises.map((e) => ({ exerciseId: e.id, name: e.name, sets: rows[e.id].filter((x) => x.done).map((x) => ({ reps: Math.round(toNumber(x.reps)), kg: toNumber(x.kg) })) })),
          });
          if (r?.error) setError(r.error);
        })}>{saving ? "Salvataggio…" : "Termina allenamento"}</button>
        <p aria-live="polite" className="w-full font-medium text-red empty:hidden">{error}</p>
      </div>
    </div>
  );
}
