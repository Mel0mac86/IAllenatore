import "server-only";
import { and, count, desc, eq, isNull, lt, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { clients, messages, users } from "@/db/schema";
import { currentUser, followedBy, isUuid, requireTrainer } from "./auth";
import type { ChatMessage } from "./chat-types";

export const PAGE = 40;

/** Chi può leggere una conversazione: il cliente stesso o il suo trainer, e nessun altro. */
export async function thread(clientId: string) {
  const user = await currentUser();
  if (!user || !isUuid(clientId)) return null;
  const mine = user.role === "trainer" ? eq(clients.trainerId, user.id) : and(eq(clients.userId, user.id), eq(clients.archived, false));
  const [c] = await (await getDb()).select().from(clients).where(and(eq(clients.id, clientId), eq(clients.link, "active"), mine));
  if (!c) return null;
  const canWrite = user.role === "client" || (!c.archived && !!c.userId && (await requireTrainer()).access.canWrite);
  return { client: c, me: user.role, user, other: user.role === "trainer" ? c.userId : c.trainerId, canWrite };
}

export async function readMessages(clientId: string, before?: Date): Promise<{ messages: ChatMessage[]; more: boolean }> {
  const rows = await (await getDb()).select().from(messages)
    .where(and(eq(messages.clientId, clientId), before && lt(messages.createdAt, before)))
    .orderBy(desc(messages.createdAt), desc(messages.id)).limit(PAGE + 1);
  return {
    more: rows.length > PAGE,
    messages: rows.slice(0, PAGE).reverse().map((m) => ({ id: m.id, sender: m.sender, body: m.body, at: m.createdAt.toISOString(), read: !!m.readAt })),
  };
}

export async function unreadFor(user: { id: string; role: "trainer" | "client" }) {
  const mine = user.role === "trainer" ? followedBy(user.id) : and(eq(clients.userId, user.id), eq(clients.archived, false), eq(clients.link, "active"));
  const [{ n }] = await (await getDb()).select({ n: count() }).from(messages).innerJoin(clients, eq(clients.id, messages.clientId))
    .where(and(mine, isNull(messages.readAt), ne(messages.sender, user.role)));
  return n;
}

/** Elenco delle conversazioni del trainer, dalla più recente. */
export async function conversations(trainerId: string) {
  const db = await getDb();
  const [people, last, unread] = await Promise.all([
    db.select({ id: clients.id, name: clients.name }).from(clients).innerJoin(users, eq(users.id, clients.userId)).where(followedBy(trainerId)),
    db.selectDistinctOn([messages.clientId], { clientId: messages.clientId, body: messages.body, sender: messages.sender, at: messages.createdAt })
      .from(messages).innerJoin(clients, eq(clients.id, messages.clientId)).where(followedBy(trainerId)).orderBy(messages.clientId, desc(messages.createdAt)),
    db.select({ clientId: messages.clientId, n: count() }).from(messages).innerJoin(clients, eq(clients.id, messages.clientId))
      .where(and(followedBy(trainerId), eq(messages.sender, "client"), isNull(messages.readAt))).groupBy(messages.clientId),
  ]);
  return people.map((p) => ({ ...p, last: last.find((l) => l.clientId === p.id) ?? null, unread: unread.find((u) => u.clientId === p.id)?.n ?? 0 }))
    .sort((a, b) => (b.last?.at.getTime() ?? 0) - (a.last?.at.getTime() ?? 0) || a.name.localeCompare(b.name, "it"));
}
