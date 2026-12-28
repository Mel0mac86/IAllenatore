"use server";
import { and, count, eq, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { aiGenerations, clients, exercises, programs } from "@/db/schema";
import { aiConfigured, draftProgram } from "@/lib/ai";
import { isUuid, ownedClient, requireActiveTrainer } from "@/lib/auth";
import { CATALOG, EQUIPMENT, MUSCLES } from "@/lib/catalog";
import { firstError, read, required, type FormState } from "@/lib/form";
import { publish } from "@/lib/live";
import { programSchema, type ProgramContent } from "@/lib/program";

const payloadSchema = z.object({
  id: z.uuid().nullable(),
  clientId: z.uuid().nullable(),
  content: programSchema,
});

export async function saveProgram(payload: unknown): Promise<{ error: string }> {
  const t = await requireActiveTrainer();
  const p = payloadSchema.safeParse(payload);
  if (!p.success) return { error: firstError(p.error) };
  const { id, content } = p.data;
  const client = p.data.clientId ? await ownedClient(t.id, p.data.clientId) : null;
  const clientId = client?.id ?? null;
  const db = await getDb();
  const values = { ...content, clientId, updatedAt: new Date() };
  const [row] = id
    ? await db.update(programs).set(values).where(and(eq(programs.id, id), eq(programs.trainerId, t.id))).returning({ id: programs.id })
    : await db.insert(programs).values({ ...values, trainerId: t.id }).returning({ id: programs.id });
  if (!row) return { error: "Scheda non trovata." };
  if (client) await publish([client.userId], { type: "data", clientId: client.id });
  revalidatePath("/app", "layout");
  redirect(clientId ? `/app/clienti/${clientId}?vista=schede` : "/app/schede");
}

async function ownedProgram(trainerId: string, id: string) {
  if (!isUuid(id)) return null;
  const [p] = await (await getDb()).select().from(programs).where(and(eq(programs.id, id), eq(programs.trainerId, trainerId)));
  return p ?? null;
}

export async function assignProgram(id: string, _: FormState, form: FormData): Promise<FormState> {
  const t = await requireActiveTrainer();
  const source = await ownedProgram(t.id, id);
  if (!source) return { error: "Scheda non trovata." };
  if (!form.get("clientId")) return { error: "Scegli un cliente." };
  const c = await ownedClient(t.id, form.get("clientId"));
  await (await getDb()).insert(programs).values({ trainerId: t.id, clientId: c.id, title: source.title, notes: source.notes, days: source.days });
  await publish([c.userId], { type: "data", clientId: c.id });
  revalidatePath("/app", "layout");
  return { ok: `Copia assegnata a ${c.name}.` };
}

export async function setProgramArchived(id: string, archived: boolean) {
  const t = await requireActiveTrainer();
  if (!isUuid(id)) return;
  const db = await getDb();
  const [p] = await db.update(programs).set({ archived: !!archived }).where(and(eq(programs.id, id), eq(programs.trainerId, t.id))).returning();
  if (p?.clientId) {
    const [c] = await db.select({ userId: clients.userId }).from(clients).where(eq(clients.id, p.clientId));
    await publish([c.userId], { type: "data", clientId: p.clientId });
  }
  revalidatePath("/app", "layout");
}

const draftSchema = z.object({
  clientId: z.uuid().nullable(),
  goal: required("Indica l'obiettivo", 300),
  level: z.enum(["principiante", "intermedio", "avanzato"]),
  daysPerWeek: z.number().int().min(1).max(7),
  minutes: z.number().int().min(15, "Durata minima 15 minuti").max(180, "Durata massima 180 minuti"),
  equipment: required("Indica l'attrezzatura disponibile", 300),
  request: z.string().trim().max(1000),
});

export async function generateDraft(input: unknown): Promise<{ error: string } | { content: ProgramContent; left: number }> {
  const t = await requireActiveTrainer();
  if (!aiConfigured()) return { error: "Il generatore IA non è ancora configurato su questo server." };
  const p = draftSchema.safeParse(input);
  if (!p.success) return { error: firstError(p.error) };
  const { clientId, ...rest } = p.data;
  const client = clientId ? await ownedClient(t.id, clientId) : null;
  const db = await getDb();

  // La quota si prenota prima della chiamata: due richieste insieme non la superano.
  const [slot] = await db.insert(aiGenerations).values({ trainerId: t.id }).returning({ id: aiGenerations.id });
  const refund = () => db.delete(aiGenerations).where(eq(aiGenerations.id, slot.id));
  const [{ n }] = await db.select({ n: count() }).from(aiGenerations)
    .where(and(eq(aiGenerations.trainerId, t.id), gt(aiGenerations.createdAt, new Date(Date.now() - 30 * 86_400_000))));
  if (n > t.access.aiPerMonth) {
    await refund();
    return { error: `Hai usato tutte le ${t.access.aiPerMonth} bozze IA degli ultimi 30 giorni previste dal piano ${t.access.name}.` };
  }
  try {
    const own = await db.select({ name: exercises.name, equipment: exercises.equipment }).from(exercises).where(eq(exercises.trainerId, t.id)).limit(300);
    const content = await draftProgram({
      ...rest, limitations: client?.limitations ?? "",
      catalog: [...CATALOG, ...own].map((e) => `${e.name} (${e.equipment})`),
    });
    return { content, left: t.access.aiPerMonth - n };
  } catch (e) {
    console.error("Generazione bozza fallita", e);
    await refund();
    return { error: "La bozza non è riuscita e non è stata conteggiata. Riprova tra poco." };
  }
}

const exerciseSchema = z.object({
  name: required("Inserisci il nome dell'esercizio"),
  muscle: z.enum(MUSCLES), equipment: z.enum(EQUIPMENT),
  // Solo https: il link viene mostrato ai clienti.
  videoUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ })], "Il video deve essere un link https").default(""),
});
export async function createExercise(_: FormState, form: FormData): Promise<FormState> {
  const t = await requireActiveTrainer();
  const p = read(exerciseSchema, form);
  if (!p.success) return { error: firstError(p.error) };
  await (await getDb()).insert(exercises).values({ ...p.data, trainerId: t.id });
  revalidatePath("/app/esercizi");
  return { ok: "Esercizio aggiunto." };
}
export async function deleteExercise(id: string) {
  const t = await requireActiveTrainer();
  if (!isUuid(id)) return;
  await (await getDb()).delete(exercises).where(and(eq(exercises.id, id), eq(exercises.trainerId, t.id)));
  revalidatePath("/app/esercizi");
}
