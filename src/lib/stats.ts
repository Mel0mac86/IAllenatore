import { addDays, mondayOf, romeDay } from "./dates";
import { logVolume, type LogEntry } from "./program";

type Log = { performedAt: Date; effort: number | null; entries: LogEntry[] };
const WEEKS = 12;
const DAY = 86_400_000;

/** Tutte le statistiche di allenamento. L'ordine dei log non conta. */
export function computeStats(input: Log[], now = new Date()) {
  const logs = [...input].sort((a, b) => a.performedAt.getTime() - b.performedAt.getTime());
  const monday = mondayOf(romeDay(now));
  const byWeek = new Map<string, { volume: number; count: number }>();
  const exercises = new Map<string, { date: string; kg: number; reps: number }[]>();

  for (const l of logs) {
    const day = romeDay(l.performedAt);
    const w = mondayOf(day);
    const cur = byWeek.get(w) ?? { volume: 0, count: 0 };
    byWeek.set(w, { volume: cur.volume + logVolume(l.entries), count: cur.count + 1 });
    for (const e of l.entries) {
      const top = e.sets.reduce<{ kg: number; reps: number } | null>((b, s) => (s.kg > 0 && s.reps > 0 && (!b || s.kg > b.kg || (s.kg === b.kg && s.reps > b.reps)) ? s : b), null);
      if (top) exercises.set(e.name, [...(exercises.get(e.name) ?? []), { date: day, kg: top.kg, reps: top.reps }]);
    }
  }

  // La settimana in corso non interrompe la serie se non è ancora iniziata.
  let streak = 0;
  for (let w = byWeek.has(monday) ? monday : addDays(monday, -7); byWeek.has(w); w = addDays(w, -7)) streak++;

  const between = (from: number, to: number) => logs.filter((l) => {
    const age = now.getTime() - l.performedAt.getTime();
    return age >= from * DAY && age < to * DAY;
  });
  const last30 = between(0, 30), prev30 = between(30, 60);
  const volume = (ls: Log[]) => Math.round(ls.reduce((t, l) => t + logVolume(l.entries), 0));
  const efforts = last30.flatMap((l) => l.effort ?? []);

  return {
    total: logs.length,
    last: logs.at(-1)?.performedAt ?? null,
    thisWeek: byWeek.get(monday)?.count ?? 0,
    streak,
    count30: last30.length,
    volume30: volume(last30),
    /** Variazione percentuale sui 30 giorni precedenti; null se manca il confronto. */
    volumeChange: volume(prev30) > 0 ? Math.round((volume(last30) / volume(prev30) - 1) * 100) : null,
    effort30: efforts.length ? Math.round((efforts.reduce((a, b) => a + b, 0) / efforts.length) * 10) / 10 : null,
    weeks: Array.from({ length: WEEKS }, (_, i) => {
      const start = addDays(monday, (i - WEEKS + 1) * 7);
      const w = byWeek.get(start);
      return { start, volume: Math.round(w?.volume ?? 0), count: w?.count ?? 0 };
    }),
    exercises: [...exercises].map(([name, points]) => ({
      name, points, best: points.reduce((b, p) => (p.kg > b.kg || (p.kg === b.kg && p.reps > b.reps) ? p : b)),
      gain: Math.round((points.at(-1)!.kg - points[0].kg) * 100) / 100,
    })).sort((a, b) => b.points.length - a.points.length || a.name.localeCompare(b.name, "it")),
  };
}
export type Stats = ReturnType<typeof computeStats>;

/** Allenamenti attesi a settimana: quelli dichiarati dal cliente, altrimenti i giorni delle schede attive. */
export const plannedPerWeek = (weeklyDays: number | null, activeDays: number) => weeklyDays ?? (Math.min(7, activeDays) || null);

export function ageFrom(birthDate: string, today: string) {
  return Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4)) - (today.slice(5) < birthDate.slice(5) ? 1 : 0);
}
