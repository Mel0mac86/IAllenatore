import "server-only";
import { and, asc, desc, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { clients, liveWorkouts, measurements, programs, workoutLogs } from "@/db/schema";
import { followedBy } from "./auth";
import type { LiveRows } from "./program";
import { computeStats, plannedPerWeek } from "./stats";

/** Dopo 20 minuti senza serie il cliente non risulta più in allenamento. */
const liveSince = () => new Date(Date.now() - 20 * 60_000);

export const progressOf = (rows: LiveRows) => {
  const all = Object.values(rows).flat();
  return { done: all.filter((r) => r.done).length, total: all.length };
};

export async function liveOf(clientId: string) {
  const [w] = await (await getDb()).select().from(liveWorkouts).where(and(eq(liveWorkouts.clientId, clientId), gt(liveWorkouts.updatedAt, liveSince())));
  return w ?? null;
}
export async function liveForTrainer(trainerId: string) {
  return (await getDb()).select({ w: liveWorkouts, name: clients.name }).from(liveWorkouts).innerJoin(clients, eq(clients.id, liveWorkouts.clientId))
    .where(and(followedBy(trainerId), gt(liveWorkouts.updatedAt, liveSince()))).orderBy(desc(liveWorkouts.updatedAt));
}

/** Usata sia dal trainer sia dal cliente: chi chiama ha già verificato l'accesso. */
export async function clientStats(c: { id: string; weeklyDays: number | null }) {
  const db = await getDb();
  const [logs, body, active] = await Promise.all([
    db.select().from(workoutLogs).where(eq(workoutLogs.clientId, c.id)).orderBy(desc(workoutLogs.performedAt)).limit(500),
    db.select().from(measurements).where(eq(measurements.clientId, c.id)).orderBy(asc(measurements.date)),
    db.select({ days: programs.days }).from(programs).where(and(eq(programs.clientId, c.id), eq(programs.archived, false))),
  ]);
  return { logs, body, stats: computeStats(logs), planned: plannedPerWeek(c.weeklyDays, active.reduce((n, p) => n + p.days.length, 0)) };
}
