"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { measurements, programs, workoutLogs } from "@/db/schema";
import { requireClient } from "@/lib/auth";
import { today } from "@/lib/dates";
import { firstError, optionalNumber, read, type FormState } from "@/lib/form";
import { logEntrySchema } from "@/lib/program";

const logSchema = z.object({
  programId: z.uuid(), dayId: z.string().max(64),
  effort: z.number().int().min(1).max(10).nullable(),
  notes: z.string().trim().max(1000, "Le note sono troppo lunghe"),
  entries: z.array(logEntrySchema).max(20),
});
export async function saveWorkout(payload: unknown): Promise<{ error: string }> {
  const { client } = await requireClient();
  if (!client) return { error: "Il tuo percorso non è attivo." };
  const p = logSchema.safeParse(payload);
  if (!p.success) return { error: firstError(p.error) };
  const db = await getDb();
  const [program] = await db.select().from(programs)
    .where(and(eq(programs.id, p.data.programId), eq(programs.clientId, client.id), eq(programs.archived, false)));
  const day = program?.days.find((d) => d.id === p.data.dayId);
  if (!day) return { error: "Questa scheda è stata modificata dal trainer. Torna indietro e riaprila." };
  const entries = p.data.entries.filter((e) => e.sets.length);
  if (!entries.length) return { error: "Segna almeno una serie prima di salvare." };
  await db.insert(workoutLogs).values({
    clientId: client.id, programId: program.id, dayId: day.id, title: `${program.title}, ${day.name}`,
    effort: p.data.effort, notes: p.data.notes, entries,
  });
  revalidatePath("/portale", "layout");
  redirect("/portale/storico?salvato=1");
}

export async function logWeight(_: FormState, form: FormData): Promise<FormState> {
  const { client } = await requireClient();
  if (!client) return { error: "Il tuo percorso non è attivo." };
  const p = read(z.object({ weightKg: optionalNumber(20, 400, "Peso").refine((n) => n !== null, "Inserisci il peso") }), form);
  if (!p.success) return { error: firstError(p.error) };
  await (await getDb()).insert(measurements).values({ clientId: client.id, date: today(), weightKg: p.data.weightKg! });
  revalidatePath("/portale", "layout");
  return { ok: "Peso registrato." };
}
