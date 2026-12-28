"use server";
import { and, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { appointments, clients, measurements, payments, users } from "@/db/schema";
import { followedBy, isUuid, ownedClient, rateLimit, requireActiveTrainer, requireTrainer } from "@/lib/auth";
import { hashToken, newToken } from "@/lib/crypto";
import { addDays, fromRomeLocal, isDay, today } from "@/lib/dates";
import { appUrl, sendEmail } from "@/lib/email";
import { emailField, firstError, optionalNumber, read, required, str, type FormState } from "@/lib/form";
import { publish } from "@/lib/live";
import { parseEuro } from "@/lib/money";
import { profileShape } from "@/lib/profile";

const clientSchema = z.object({
  name: required("Inserisci il nome del cliente"),
  email: z.union([z.literal(""), emailField], "Inserisci un'email valida").default(""),
  ...profileShape, notes: str(3000),
});

/** Avvisa cliente e trainer che i dati di un cliente sono cambiati. */
const changed = (c: { id: string; userId: string | null; trainerId: string }) => publish([c.userId, c.trainerId], { type: "data", clientId: c.id });

async function roomForClient(t: Awaited<ReturnType<typeof requireActiveTrainer>>): Promise<string | null> {
  const [{ n }] = await (await getDb()).select({ n: count() }).from(clients)
    .where(followedBy(t.id));
  return n >= t.access.maxClients
    ? `Il piano ${t.access.name} arriva a ${t.access.maxClients} clienti attivi. Archivia un cliente o passa a Pro.` : null;
}

export async function createClient(_: FormState, form: FormData): Promise<FormState> {
  const t = await requireActiveTrainer();
  const p = read(clientSchema, form);
  if (!p.success) return { error: firstError(p.error) };
  const full = await roomForClient(t);
  if (full) return { error: full };
  const [c] = await (await getDb()).insert(clients).values({ ...p.data, trainerId: t.id }).returning({ id: clients.id });
  redirect(`/app/clienti/${c.id}`);
}

export async function updateClient(id: string, _: FormState, form: FormData): Promise<FormState> {
  const t = await requireActiveTrainer();
  const c = await ownedClient(t.id, id);
  const p = read(clientSchema, form);
  if (!p.success) return { error: firstError(p.error) };
  // Un invito già spedito vale per il vecchio indirizzo: cambiando email decade.
  const invite = p.data.email !== c.email ? { inviteTokenHash: null, inviteExpiresAt: null } : {};
  await (await getDb()).update(clients).set({ ...p.data, ...invite }).where(eq(clients.id, c.id));
  await changed(c);
  revalidatePath(`/app/clienti/${id}`);
  return { ok: "Dati salvati." };
}

export async function setArchived(id: string, archived: boolean, _: FormState): Promise<FormState> {
  const t = await requireActiveTrainer();
  const c = await ownedClient(t.id, id);
  if (!archived && c.archived) {
    const full = await roomForClient(t);
    if (full) return { error: full };
  }
  await (await getDb()).update(clients).set({ archived: !!archived }).where(eq(clients.id, c.id));
  await changed(c);
  revalidatePath("/app", "layout");
  return { ok: archived ? "Cliente archiviato." : "Cliente riattivato." };
}

/** Risposta del trainer alla richiesta di un cliente che si è registrato da solo. */
export async function answerRequest(id: string, accept: boolean, _: FormState): Promise<FormState> {
  const t = await requireActiveTrainer();
  if (!isUuid(id)) return { error: "Richiesta non trovata." };
  if (accept) {
    const full = await roomForClient(t);
    if (full) return { error: full };
  }
  const [c] = await (await getDb()).update(clients).set({ link: accept ? "active" : "rejected" })
    .where(and(eq(clients.id, id), eq(clients.trainerId, t.id), eq(clients.link, "pending"))).returning();
  if (!c) return { error: "La richiesta non è più valida." };
  await changed(c);
  revalidatePath("/app", "layout");
  if (accept) redirect(`/app/clienti/${c.id}`);
  return { ok: "Richiesta rifiutata." };
}

/** Cancellazione definitiva, sempre possibile anche a prova scaduta (diritto all'oblio). */
export async function deleteClient(id: string, _: FormState, form: FormData): Promise<FormState> {
  const t = await requireTrainer();
  const c = await ownedClient(t.id, id);
  if (String(form.get("confirm") ?? "").trim() !== c.name) return { error: "Scrivi il nome del cliente esattamente come appare." };
  await (await getDb()).transaction(async (tx) => {
    await tx.delete(clients).where(eq(clients.id, c.id));
    if (c.userId) {
      const [{ n }] = await tx.select({ n: count() }).from(clients).where(eq(clients.userId, c.userId));
      if (n === 0) await tx.delete(users).where(and(eq(users.id, c.userId), eq(users.role, "client")));
    }
  });
  await changed(c);
  revalidatePath("/app", "layout");
  redirect("/app/clienti");
}

export async function inviteClient(id: string, _: FormState): Promise<FormState> {
  const t = await requireActiveTrainer();
  const c = await ownedClient(t.id, id);
  if (!c.email) return { error: "Aggiungi prima l'email del cliente." };
  if (c.userId) return { error: "Il cliente ha già accesso al portale." };
  if (!(await rateLimit(`invite:${t.id}`, 30, 60))) return { error: "Hai inviato molti inviti. Riprova tra un'ora." };
  const token = newToken();
  await (await getDb()).update(clients)
    .set({ inviteTokenHash: hashToken(token), inviteExpiresAt: new Date(Date.now() + 7 * 86_400_000) }).where(eq(clients.id, c.id));
  const link = `${appUrl()}/invito/${token}`;
  const sent = await sendEmail(c.email, `${t.name} ti invita su IAllenatore`,
    `Ciao ${c.name},\n\n${t.name} ha preparato il tuo spazio di allenamento. Attivalo entro 7 giorni da questo link:\n${link}`);
  return { ok: sent ? `Invito inviato a ${c.email}. Puoi anche condividere il link:` : "Copia il link e mandalo al cliente. Vale 7 giorni:", link };
}

const measurementSchema = z.object({
  date: z.string().refine((d) => isDay(d) && d <= today(), "Inserisci una data valida, non futura"),
  weightKg: optionalNumber(20, 400, "Peso").refine((n) => n !== null, "Inserisci il peso"),
  bodyFat: optionalNumber(2, 70, "Massa grassa"),
  waistCm: optionalNumber(30, 250, "Vita"),
});
export async function addMeasurement(id: string, _: FormState, form: FormData): Promise<FormState> {
  const t = await requireActiveTrainer();
  const c = await ownedClient(t.id, id);
  const p = read(measurementSchema, form);
  if (!p.success) return { error: firstError(p.error) };
  await (await getDb()).insert(measurements).values({ ...p.data, weightKg: p.data.weightKg!, clientId: c.id });
  await changed(c);
  revalidatePath(`/app/clienti/${id}`);
  return { ok: "Misura registrata." };
}

export async function deleteMeasurement(clientId: string, id: string) {
  const t = await requireActiveTrainer();
  const c = await ownedClient(t.id, clientId);
  if (isUuid(id)) await (await getDb()).delete(measurements).where(and(eq(measurements.id, id), eq(measurements.clientId, c.id)));
  await changed(c);
  revalidatePath(`/app/clienti/${clientId}`);
}

const appointmentSchema = z.object({
  clientId: z.uuid("Scegli un cliente"),
  day: z.string().refine(isDay, "Inserisci una data valida"),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Inserisci un orario valido"),
  durationMin: z.coerce.number().int().min(10, "Durata minima 10 minuti").max(480, "Durata massima 8 ore"),
  location: str(120),
  weeks: z.coerce.number().int().min(1, "Indica almeno una settimana").max(26, "Massimo 26 settimane"),
});
export async function createAppointments(_: FormState, form: FormData): Promise<FormState> {
  const t = await requireActiveTrainer();
  const p = read(appointmentSchema, form);
  if (!p.success) return { error: firstError(p.error) };
  const { clientId, day, time, durationMin, location, weeks } = p.data;
  const c = await ownedClient(t.id, clientId);
  await (await getDb()).insert(appointments).values(Array.from({ length: weeks }, (_, i) => ({
    trainerId: t.id, clientId: c.id, durationMin, location, startsAt: fromRomeLocal(`${addDays(day, i * 7)}T${time}`),
  })));
  await changed(c);
  revalidatePath("/app", "layout");
  return { ok: weeks === 1 ? "Seduta aggiunta." : `${weeks} sedute aggiunte.` };
}

export async function setAppointmentStatus(id: string, status: "scheduled" | "completed" | "cancelled") {
  const t = await requireActiveTrainer();
  if (!isUuid(id) || !["scheduled", "completed", "cancelled"].includes(status)) return;
  const db = await getDb();
  const [a] = await db.update(appointments).set({ status }).where(and(eq(appointments.id, id), eq(appointments.trainerId, t.id))).returning();
  if (a) await changed((await db.select().from(clients).where(eq(clients.id, a.clientId)))[0]);
  revalidatePath("/app", "layout");
}

const paymentSchema = z.object({
  clientId: z.uuid("Scegli un cliente"),
  amount: z.string().transform(parseEuro).refine((n) => n !== null, "Inserisci un importo valido, per esempio 45,50"),
  description: required("Descrivi il pagamento, per esempio \"Pacchetto 10 sedute\""),
  dueDate: z.string().refine(isDay, "Inserisci una scadenza valida"),
  paid: z.literal("on").optional(),
});
export async function createPayment(_: FormState, form: FormData): Promise<FormState> {
  const t = await requireActiveTrainer();
  const p = read(paymentSchema, form);
  if (!p.success) return { error: firstError(p.error) };
  const c = await ownedClient(t.id, p.data.clientId);
  await (await getDb()).insert(payments).values({
    trainerId: t.id, clientId: c.id, amountCents: p.data.amount!, description: p.data.description,
    dueDate: p.data.dueDate, paidOn: p.data.paid ? today() : null,
  });
  revalidatePath("/app", "layout");
  return { ok: "Pagamento registrato." };
}

export async function setPaid(id: string, paid: boolean) {
  const t = await requireActiveTrainer();
  if (!isUuid(id)) return;
  await (await getDb()).update(payments).set({ paidOn: paid ? today() : null }).where(and(eq(payments.id, id), eq(payments.trainerId, t.id)));
  revalidatePath("/app", "layout");
}
export async function deletePayment(id: string) {
  const t = await requireActiveTrainer();
  if (!isUuid(id)) return;
  await (await getDb()).delete(payments).where(and(eq(payments.id, id), eq(payments.trainerId, t.id)));
  revalidatePath("/app", "layout");
}
