import type { Metadata } from "next";
import { and, desc, eq, gt } from "drizzle-orm";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/ui";
import { WorkoutLogger } from "@/components/workout-logger";
import { getDb } from "@/db";
import { exercises, liveWorkouts, programs, workoutLogs } from "@/db/schema";
import { isUuid, requireClient } from "@/lib/auth";
import { CATALOG } from "@/lib/catalog";
import type { LogEntry } from "@/lib/program";

export const metadata: Metadata = { title: "Allenamento" };
export default async function Page({ params }: { params: Promise<{ programId: string; dayId: string }> }) {
  const { client } = await requireClient();
  const { programId, dayId } = await params;
  if (!client || !isUuid(programId)) notFound();
  const db = await getDb();
  const [p] = await db.select().from(programs).where(and(eq(programs.id, programId), eq(programs.clientId, client.id), eq(programs.archived, false)));
  const day = p?.days.find((d) => d.id === dayId);
  if (!day) notFound();
  const [logs, own, [open]] = await Promise.all([
    db.select({ entries: workoutLogs.entries }).from(workoutLogs).where(eq(workoutLogs.clientId, client.id)).orderBy(desc(workoutLogs.performedAt)).limit(30),
    db.select().from(exercises).where(eq(exercises.trainerId, client.trainerId)),
    // Un allenamento lasciato a metà da meno di 3 ore riparte da dove era.
    db.select().from(liveWorkouts).where(and(eq(liveWorkouts.clientId, client.id), eq(liveWorkouts.programId, p.id), eq(liveWorkouts.dayId, day.id), gt(liveWorkouts.updatedAt, new Date(Date.now() - 3 * 3_600_000)))),
  ]);
  const names = new Set(day.exercises.map((e) => e.name));
  const previous: Record<string, LogEntry["sets"]> = {};
  for (const l of logs) for (const e of l.entries) if (names.has(e.name)) previous[e.name] ??= e.sets;
  return (
    <>
      <PageHead title={day.name} sub={p.title} />
      <WorkoutLogger programId={p.id} day={day} resume={open?.rows ?? null} previous={previous}
        barbell={[...CATALOG, ...own].filter((e) => e.equipment === "Bilanciere" && names.has(e.name)).map((e) => e.name)}
        videos={Object.fromEntries(own.filter((e) => e.videoUrl && names.has(e.name)).map((e) => [e.name, e.videoUrl]))} />
    </>
  );
}
