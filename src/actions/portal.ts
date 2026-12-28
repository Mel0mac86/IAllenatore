"use server";
import { and, desc, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { clients, liveWorkouts, measurements, programs, trainers, users, workoutLogs } from "@/db/schema";
import { requireClient } from "@/lib/auth";
import { today } from "@/lib/dates";
import { firstError, optionalNumber, read, required, str, type FormState } from "@/lib/form";
import { publish } from "@/lib/live";
import { profileShape } from "@/lib/profile";
import { liveRowsSchema, logEntrySchema } from "@/lib/program";

const INACTIVE = "Il tuo percorso non è attivo.";

async function ownDay(clientId: string, programId: string, dayId: string) {
  const [program] = await (await getDb()).select().from(programs)
    .where(and(eq(programs.id, programId), eq(programs.clientId, clientId), eq(programs.archived, false)));
  const day = program?.days.find((d) => d.id === dayId);
  return day ? { program, day, title: `${program.title}, ${day.name}` } : null;
}

/** Ogni serie spuntata arriva qui: il trainer la vede subito. */
export async function trackWorkout(payload: unknown): Promise<void> {
  const { client } = await requireClient();
  const p = z.object({ programId: z.uuid(), dayId: z.string().max(64), rows: liveRowsSchema }).safeParse(payload);
  if (!client || !p.success) return;
  const { programId, dayId, rows } = p.data;
  const found = await ownDay(client.id, programId, dayId);
  if (!found) return;
  const exercises = found.day.exercises.map(({ id, name }) => ({ id, name }));
  const clean = Object.fromEntries(exercises.map((e) => [e.id, rows[e.id] ?? []]));
  const now = new Date();
  const db = await getDb();
  const [current] = await db.select().from(liveWorkouts).where(eq(liveWorkouts.clientId, client.id));
  const same = current && current.programId === programId && current.dayId === dayId && now.getTime() - current.updatedAt.getTime() < 3 * 3_600_000;
  const values = { programId, dayId, title: found.title, exercises, rows: clean, startedAt: same ? current.startedAt : now, updatedAt: now };
  await db.insert(liveWorkouts).values({ clientId: client.id, ...values }).onConflictDoUpdate({ target: liveWorkouts.clientId, set: values });
  await publish([client.trainerId], { type: "data", clientId: client.id });
}

const logSchema = z.object({
  programId: z.uuid(), dayId: z.string().max(64),
  effort: z.number().int().min(1).max(10).nullable(),
  notes: z.string().trim().max(1000, "Le note sono troppo lunghe"),
  entries: z.array(logEntrySchema).max(20),
});
export async function saveWorkout(payload: unknown): Promise<{ error: string }> {
  const { client } = await requireClient();
  if (!client) return { error: INACTIVE };
  const p = logSchema.safeParse(payload);
  if (!p.success) return { error: firstError(p.error) };
  const found = await ownDay(client.id, p.data.programId, p.data.dayId);
  if (!found) return { error: "Questa scheda è stata modificata dal trainer. Torna indietro e riaprila." };
  const entries = p.data.entries.filter((e) => e.sets.length);
  if (!entries.length) return { error: "Segna almeno una serie prima di salvare." };
  await (await getDb()).transaction(async (tx) => {
    await tx.insert(workoutLogs).values({
      clientId: client.id, programId: found.program.id, dayId: found.day.id, title: found.title,
      effort: p.data.effort, notes: p.data.notes, entries,
    });
    await tx.delete(liveWorkouts).where(eq(liveWorkouts.clientId, client.id));
  });
  await publish([client.trainerId, client.userId], { type: "data", clientId: client.id });
  revalidatePath("/portale", "layout");
  redirect("/portale/storico?salvato=1");
}

export async function logWeight(_: FormState, form: FormData): Promise<FormState> {
  const { client } = await requireClient();
  if (!client) return { error: INACTIVE };
  const p = read(z.object({
    weightKg: optionalNumber(20, 400, "Peso").refine((n) => n !== null, "Inserisci il peso"),
    bodyFat: optionalNumber(2, 70, "Massa grassa"), waistCm: optionalNumber(30, 250, "Vita"),
  }), form);
  if (!p.success) return { error: firstError(p.error) };
  await (await getDb()).insert(measurements).values({ ...p.data, weightKg: p.data.weightKg!, clientId: client.id, date: today() });
  await publish([client.trainerId], { type: "data", clientId: client.id });
  revalidatePath("/portale", "layout");
  return { ok: "Misura registrata." };
}

export async function saveOwnProfile(_: FormState, form: FormData): Promise<FormState> {
  const { user, client, request } = await requireClient();
  const target = client ?? request;
  if (!target) return { error: "Scegli prima un trainer." };
  const p = read(z.object({ name: required("Inserisci il tuo nome"), ...profileShape }), form);
  if (!p.success) return { error: firstError(p.error) };
  const db = await getDb();
  await db.update(users).set({ name: p.data.name }).where(eq(users.id, user.id));
  await db.update(clients).set(p.data).where(eq(clients.id, target.id));
  await publish([target.trainerId], { type: "data", clientId: target.id });
  revalidatePath("/portale", "layout");
  return { ok: "Profilo salvato." };
}

/** Richiesta a un trainer da parte di chi ha già un account ma nessun percorso attivo. */
export async function requestTrainer(_: FormState, form: FormData): Promise<FormState> {
  const { user, client, request } = await requireClient();
  if (client) return { error: "Hai già un trainer." };
  const p = read(z.object({
    trainerId: z.uuid("Scegli il tuo trainer"), message: str(300),
    consent: z.literal("on", "Serve il consenso per condividere il tuo profilo con questo trainer."),
  }), form);
  if (!p.success) return { error: firstError(p.error) };
  const { trainerId, message } = p.data;
  const db = await getDb();
  const [trainer] = await db.select({ id: trainers.userId }).from(trainers).where(eq(trainers.userId, trainerId));
  if (!trainer) return { error: "Questo trainer non è più disponibile. Scegline un altro." };
  const link = { trainerId, requestMessage: message, link: "pending" as const, healthConsentAt: new Date() };
  if (request) {
    await db.update(clients).set(link).where(and(eq(clients.id, request.id), ne(clients.link, "active")));
    if (request.trainerId !== trainerId) await publish([request.trainerId], { type: "data" });
  } else {
    // Riparte dal profilo del percorso precedente, senza portare con sé le note private del vecchio trainer.
    const [old] = await db.select({
      phone: clients.phone, goal: clients.goal, level: clients.level, limitations: clients.limitations,
      birthDate: clients.birthDate, heightCm: clients.heightCm, weeklyDays: clients.weeklyDays,
    }).from(clients).where(eq(clients.userId, user.id)).orderBy(desc(clients.createdAt)).limit(1);
    await db.insert(clients).values({ ...old, ...link, userId: user.id, name: user.name, email: user.email }).onConflictDoNothing();
  }
  await publish([trainerId], { type: "data" });
  revalidatePath("/portale", "layout");
  return { ok: "Richiesta inviata." };
}
