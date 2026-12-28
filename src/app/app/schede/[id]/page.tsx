import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ProgramBuilder } from "@/components/program-builder";
import { PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { clients, programs } from "@/db/schema";
import { isUuid, requireTrainer } from "@/lib/auth";
import { builderData } from "@/lib/builder-data";

export const metadata: Metadata = { title: "Modifica scheda" };
export const maxDuration = 300;
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const t = await requireTrainer();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [row] = await (await getDb()).select({ p: programs, c: { id: clients.id, name: clients.name, goal: clients.goal, level: clients.level } })
    .from(programs).leftJoin(clients, eq(clients.id, programs.clientId)).where(and(eq(programs.id, id), eq(programs.trainerId, t.id)));
  if (!row) notFound();
  const data = await builderData(t);
  // Il cliente della scheda può essere archiviato: va comunque mostrato nel menu.
  const people = row.c && !data.clients.some((c) => c.id === row.c!.id) ? [row.c, ...data.clients] : data.clients;
  const { title, notes, days } = row.p;
  return <><PageHead title="Modifica scheda" /><ProgramBuilder id={id} clientId={row.p.clientId} content={{ title, notes, days }} {...data} clients={people} /></>;
}
