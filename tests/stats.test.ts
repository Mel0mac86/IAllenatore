import { expect, it } from "vitest";
import { ageFrom, computeStats, plannedPerWeek } from "@/lib/stats";

const now = new Date("2026-06-17T12:00:00Z"); // mercoledì
const log = (day: string, kg: number, effort: number | null = null) => ({
  performedAt: new Date(`${day}T18:00:00Z`), effort,
  entries: [{ exerciseId: "a", name: "Squat", sets: [{ reps: 5, kg }, { reps: 8, kg: kg - 10 }] }],
});

it("calcola volumi, serie di settimane e record", () => {
  const s = computeStats([log("2026-06-16", 100, 8), log("2026-06-09", 95, 7), log("2026-06-02", 90), log("2026-05-10", 80)], now);
  expect(s).toMatchObject({ total: 4, thisWeek: 1, streak: 3, count30: 3, effort30: 7.5 });
  expect(s.volume30).toBe(500 + 720 + 475 + 680 + 450 + 640);
  expect(s.volumeChange).toBe(Math.round((3465 / 960 - 1) * 100));
  expect(s.weeks).toHaveLength(12);
  expect(s.weeks.at(-1)).toMatchObject({ start: "2026-06-15", count: 1, volume: 1220 });
  expect(s.exercises[0]).toMatchObject({ name: "Squat", best: { kg: 100, reps: 5, date: "2026-06-16" }, gain: 20 });
});
it("non azzera la serie a inizio settimana e regge l'assenza di dati", () => {
  expect(computeStats([log("2026-06-09", 95)], now).streak).toBe(1);
  expect(computeStats([], now)).toMatchObject({ total: 0, last: null, streak: 0, volumeChange: null, effort30: null });
});
it("ricava programma settimanale ed età", () => {
  expect([plannedPerWeek(3, 2), plannedPerWeek(null, 2), plannedPerWeek(null, 0)]).toEqual([3, 2, null]);
  expect([ageFrom("1990-06-17", "2026-06-17"), ageFrom("1990-06-18", "2026-06-17")]).toEqual([36, 35]);
});
