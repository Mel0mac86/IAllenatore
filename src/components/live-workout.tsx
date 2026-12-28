import type { liveWorkouts } from "@/db/schema";
import { progressOf } from "@/lib/client-data";
import { fmtTime } from "@/lib/dates";

export function ProgressBar({ done, total }: { done: number; total: number }) {
  return <div role="progressbar" aria-label="Serie completate" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total} className="h-2 overflow-hidden rounded-full bg-[#d5dde8]"><div className="h-full rounded-full bg-green transition-[width]" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>;
}

/** L'allenamento che il cliente sta facendo adesso, serie per serie. */
export function LiveWorkout({ w }: { w: typeof liveWorkouts.$inferSelect }) {
  const { done, total } = progressOf(w.rows);
  return (
    <section className="card grid gap-4 border-green/40" aria-label="Allenamento in corso">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2.5"><span className="live-dot" />In allenamento ora</h2>
        <span className="text-sm text-muted">{w.title}, dalle {fmtTime(w.startedAt)}</span>
      </div>
      <div className="grid gap-1.5"><ProgressBar done={done} total={total} /><p className="text-sm font-semibold tabular-nums">{done} serie su {total}</p></div>
      <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {w.exercises.map((e) => (
          <li key={e.id}><span className="font-medium">{e.name}</span>
            <span className="mt-1 flex flex-wrap gap-1.5">{(w.rows[e.id] ?? []).map((r, i) => (
              <span key={i} className={`rounded-md px-2 py-0.5 text-sm tabular-nums ${r.done ? "bg-green-soft font-semibold text-green" : "bg-bg text-muted"}`}>{r.done ? `${r.reps || 0}${r.kg ? `×${r.kg} kg` : ""}` : `Serie ${i + 1}`}</span>
            ))}</span></li>
        ))}
      </ul>
    </section>
  );
}
