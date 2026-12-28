import "server-only";
import { and, eq, gt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { clients, rateLimits, sessions, trainers, users } from "@/db/schema";
import { hashToken, newToken } from "./crypto";
import { accessOf } from "./plans";

const COOKIE = "sessione";
const DAYS = 30;

export async function startSession(userId: string) {
  const db = await getDb();
  const token = newToken();
  const expiresAt = new Date(Date.now() + DAYS * 86_400_000);
  await db.insert(sessions).values({ tokenHash: hashToken(token), userId, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await getDb()).delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  jar.delete(COOKIE);
}

export const currentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await (await getDb())
    .select({ id: users.id, role: users.role, name: users.name, email: users.email })
    .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())));
  return row ?? null;
});

export const homeFor = (role: "trainer" | "client") => (role === "trainer" ? "/app" : "/portale");

export const requireTrainer = cache(async () => {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== "trainer") redirect("/portale");
  const [trainer] = await (await getDb()).select().from(trainers).where(eq(trainers.userId, user.id));
  return { ...user, trainer, access: accessOf(trainer) };
});

/** Da usare in ogni azione che modifica dati: blocca gli account con prova scaduta. */
export async function requireActiveTrainer() {
  const t = await requireTrainer();
  if (!t.access.canWrite) redirect("/app/abbonamento");
  return t;
}

/** `client` è il percorso attivo; `request` la richiesta a un trainer in attesa o rifiutata. */
export const requireClient = cache(async () => {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== "client") redirect("/app");
  const rows = await (await getDb()).select().from(clients)
    .where(and(eq(clients.userId, user.id), eq(clients.archived, false))).orderBy(clients.createdAt);
  return { user, client: rows.find((c) => c.link === "active") ?? null, request: rows.find((c) => c.link !== "active") ?? null };
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: unknown): s is string => typeof s === "string" && UUID.test(s);

/** I clienti che il trainer segue adesso: esclude archiviati e richieste non accettate. */
export const followedBy = (trainerId: string) =>
  and(eq(clients.trainerId, trainerId), eq(clients.archived, false), eq(clients.link, "active"));

/** Ogni accesso a un cliente passa da qui: quello di un altro trainer risulta inesistente. */
export async function ownedClient(trainerId: string, id: unknown) {
  if (!isUuid(id)) notFound();
  const [c] = await (await getDb()).select().from(clients)
    .where(and(eq(clients.id, id), eq(clients.trainerId, trainerId), eq(clients.link, "active")));
  if (!c) notFound();
  return c;
}

/** Vero se il tentativo è ammesso. */
export async function rateLimit(key: string, max: number, minutes: number) {
  const now = new Date();
  const resetAt = new Date(now.getTime() + minutes * 60_000);
  const expired = sql`${rateLimits.resetAt} < ${now.toISOString()}::timestamptz`;
  const [row] = await (await getDb()).insert(rateLimits).values({ key, count: 1, resetAt }).onConflictDoUpdate({
    target: rateLimits.key,
    set: {
      count: sql`case when ${expired} then 1 else ${rateLimits.count} + 1 end`,
      resetAt: sql`case when ${expired} then ${resetAt.toISOString()}::timestamptz else ${rateLimits.resetAt} end`,
    },
  }).returning({ count: rateLimits.count });
  return row.count <= max;
}
