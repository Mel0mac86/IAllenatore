"use server";
import { and, eq, gt } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { clients, passwordResets, sessions, trainers, users } from "@/db/schema";
import { currentUser, endSession, homeFor, rateLimit, requireTrainer, startSession } from "@/lib/auth";
import { hashPassword, hashToken, newToken, verifyPassword } from "@/lib/crypto";
import { appUrl, sendEmail } from "@/lib/email";
import { emailField, firstError, newPassword, read, required, str, type FormState } from "@/lib/form";
import { TRIAL_DAYS } from "@/lib/plans";

const TOO_MANY = "Troppi tentativi. Riprova tra 15 minuti.";
const BAD_LOGIN = "Email o password non corrette.";
let dummyHash: Promise<string> | undefined;

async function checkCredentials(email: string, password: string) {
  const [user] = await (await getDb()).select().from(users).where(eq(users.email, email));
  // Stesso lavoro anche se l'utente non esiste, per non rivelarlo dai tempi di risposta.
  const ok = await verifyPassword(password, user?.passwordHash ?? (await (dummyHash ??= hashPassword(newToken()))));
  return user && ok ? user : null;
}

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const p = read(z.object({ name: required("Inserisci il tuo nome"), email: emailField, password: newPassword }), form);
  if (!p.success) return { error: firstError(p.error) };
  const passwordHash = await hashPassword(p.data.password);
  const userId = await (await getDb()).transaction(async (tx) => {
    const [u] = await tx.insert(users).values({ role: "trainer", name: p.data.name, email: p.data.email, passwordHash })
      .onConflictDoNothing().returning({ id: users.id });
    if (!u) return null;
    await tx.insert(trainers).values({ userId: u.id, trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 86_400_000) });
    return u.id;
  });
  if (!userId) return { error: "Esiste già un account con questa email. Accedi o recupera la password." };
  await startSession(userId);
  redirect("/app");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const p = read(z.object({ email: emailField, password: z.string().min(1, "Inserisci la password").max(200) }), form);
  if (!p.success) return { error: firstError(p.error) };
  if (!(await rateLimit(`login:${p.data.email}`, 10, 15))) return { error: TOO_MANY };
  const user = await checkCredentials(p.data.email, p.data.password);
  if (!user) return { error: BAD_LOGIN };
  await startSession(user.id);
  redirect(homeFor(user.role));
}

export async function logout() {
  await endSession();
  redirect("/login");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const p = read(z.object({ email: emailField }), form);
  if (!p.success) return { error: firstError(p.error) };
  if (!(await rateLimit(`reset:${p.data.email}`, 3, 15))) return { error: TOO_MANY };
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.email, p.data.email));
  if (user) {
    const token = newToken();
    await db.insert(passwordResets).values({ tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + 3_600_000) });
    await sendEmail(user.email, "Reimposta la password di IAllenatore",
      `Ciao ${user.name},\n\nper scegliere una nuova password apri questo link entro un'ora:\n${appUrl()}/reimposta/${token}\n\nSe non l'hai chiesto tu, ignora questa email.`);
  }
  return { ok: "Se l'email è registrata, riceverai a breve un link per scegliere una nuova password." };
}

export async function resetPassword(token: string, _: FormState, form: FormData): Promise<FormState> {
  const p = read(z.object({ password: newPassword }), form);
  if (!p.success) return { error: firstError(p.error) };
  const passwordHash = await hashPassword(p.data.password);
  const userId = await (await getDb()).transaction(async (tx) => {
    // Eliminare il token mentre lo si legge lo rende utilizzabile una sola volta.
    const [r] = await tx.delete(passwordResets)
      .where(and(eq(passwordResets.tokenHash, hashToken(String(token))), gt(passwordResets.expiresAt, new Date()))).returning();
    if (!r) return null;
    await tx.update(users).set({ passwordHash }).where(eq(users.id, r.userId));
    await tx.delete(sessions).where(eq(sessions.userId, r.userId));
    await tx.delete(passwordResets).where(eq(passwordResets.userId, r.userId));
    return r.userId;
  });
  if (!userId) return { error: "Il link è scaduto o già usato. Richiedine uno nuovo." };
  await startSession(userId);
  redirect("/");
}

export async function acceptInvite(token: string, _: FormState, form: FormData): Promise<FormState> {
  const p = read(z.object({
    password: z.string().min(1, "Inserisci la password").max(200),
    consent: z.literal("on", "Per usare l'app serve il consenso al trattamento dei dati sulla salute."),
  }), form);
  if (!p.success) return { error: firstError(p.error) };
  const db = await getDb();
  const valid = and(eq(clients.inviteTokenHash, hashToken(String(token))), gt(clients.inviteExpiresAt, new Date()));
  const [client] = await db.select().from(clients).where(valid);
  if (!client) return { error: "L'invito è scaduto o già usato. Chiedi un nuovo link al tuo trainer." };

  const [existing] = await db.select().from(users).where(eq(users.email, client.email));
  let userId = existing?.id;
  if (existing) {
    if (existing.role !== "client") return { error: "Questa email appartiene a un account trainer. Chiedi un invito con un'altra email." };
    if (!(await rateLimit(`login:${existing.email}`, 10, 15))) return { error: TOO_MANY };
    if (!(await checkCredentials(existing.email, p.data.password))) return { error: "Password non corretta." };
  } else {
    const pw = newPassword.safeParse(p.data.password);
    if (!pw.success) return { error: firstError(pw.error) };
    const [u] = await db.insert(users).values({ role: "client", name: client.name, email: client.email, passwordHash: await hashPassword(pw.data) })
      .onConflictDoNothing().returning({ id: users.id });
    userId = u?.id;
  }
  if (!userId) return { error: "Non è stato possibile creare l'account. Riprova." };
  const linked = await db.update(clients).set({ userId, healthConsentAt: new Date(), inviteTokenHash: null, inviteExpiresAt: null })
    .where(and(valid, eq(clients.id, client.id))).returning({ id: clients.id });
  if (!linked.length) return { error: "L'invito è già stato usato." };
  await startSession(userId);
  redirect("/portale");
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const p = read(z.object({ current: z.string().min(1, "Inserisci la password attuale").max(200), password: newPassword }), form);
  if (!p.success) return { error: firstError(p.error) };
  if (!(await rateLimit(`login:${user.email}`, 10, 15))) return { error: TOO_MANY };
  if (!(await checkCredentials(user.email, p.data.current))) return { error: "La password attuale non è corretta." };
  const db = await getDb();
  await db.update(users).set({ passwordHash: await hashPassword(p.data.password) }).where(eq(users.id, user.id));
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  await startSession(user.id);
  return { ok: "Password aggiornata. Gli altri dispositivi sono stati disconnessi." };
}

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const t = await requireTrainer();
  const p = read(z.object({ name: required("Inserisci il tuo nome"), businessName: str(120) }), form);
  if (!p.success) return { error: firstError(p.error) };
  const db = await getDb();
  await db.update(users).set({ name: p.data.name }).where(eq(users.id, t.id));
  await db.update(trainers).set({ businessName: p.data.businessName }).where(eq(trainers.userId, t.id));
  return { ok: "Profilo salvato." };
}
