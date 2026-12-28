import type { workoutLogs } from "@/db/schema";
import { fmtDay } from "@/lib/dates";
import { logVolume } from "@/lib/program";
import { Empty } from "./ui";

export function LogList({ logs, empty }: { logs: (typeof workoutLogs.$inferSelect)[]; empty: string }) {
  if (!logs.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="rows">
      {logs.map((l) => {
        const volume = Math.round(logVolume(l.entries));
        return (
          <li key={l.id}>
            <details className="py-3">
              <summary className="cursor-pointer">
                <span className="font-semibold">{l.title}</span>{" "}
                <span className="text-sm text-muted">{[fmtDay(l.performedAt), l.effort && `fatica ${l.effort}/10`, volume > 0 && `${volume.toLocaleString("it-IT", { useGrouping: "always" })} kg sollevati`].filter(Boolean).join(", ")}</span>
              </summary>
              <dl className="mt-2 grid gap-1 pl-4 text-sm">
                {l.entries.map((e, i) => (
                  <div key={i} className="flex flex-wrap gap-x-3">
                    <dt className="font-medium">{e.name}</dt>
                    <dd className="text-muted tabular-nums">{e.sets.map((s) => (s.kg ? `${s.reps}×${s.kg.toLocaleString("it-IT")} kg` : `${s.reps}`)).join(", ")}</dd>
                  </div>
                ))}
                {l.notes && <p className="mt-1 whitespace-pre-line">Note: {l.notes}</p>}
              </dl>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
