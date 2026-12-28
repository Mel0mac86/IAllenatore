import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/ui";
import { WorkoutLogger } from "@/components/workout-logger";
import { getDb } from "@/db";
import { exercises, programs, workoutLogs } from "@/db/schema";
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
  const [logs, own] = await Promise.all([
    db.select({ entries: workoutLogs.entries }).from(workoutLogs).where(eq(workoutLogs.clientId, client.id)).orderBy(desc(workoutLogs.performedAt)).limit(30),
    db.select().from(exercises).where(eq(exercises.trainerId, client.trainerId)),
  ]);
  const names = new Set(day.exercises.map((e) => e.name));
  const previous: Record<string, LogEntry["sets"]> = {};
  for (const l of logs) for (const e of l.entries) if (names.has(e.name)) previous[e.name] ??= e.sets;
  return (
    <>
      <PageHead title={day.name} sub={p.title} />
      <WorkoutLogger programId={p.id} day={day} previous={previous}
        barbell={[...CATALOG, ...own].filter((e) => e.equipment === "Bilanciere" && names.has(e.name)).map((e) => e.name)}
        videos={Object.fromEntries(own.filter((e) => e.videoUrl && names.has(e.name)).map((e) => [e.name, e.videoUrl]))} />
    </>
  );
}
