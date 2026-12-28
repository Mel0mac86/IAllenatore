import "server-only";
import { and, asc, count, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { aiGenerations, clients, exercises } from "@/db/schema";
import { aiConfigured } from "./ai";
import type { requireTrainer } from "./auth";
import { CATALOG } from "./catalog";

export async function builderData(t: Awaited<ReturnType<typeof requireTrainer>>) {
  const db = await getDb();
  const [people, own, [{ n }]] = await Promise.all([
    db.select({ id: clients.id, name: clients.name, goal: clients.goal, level: clients.level }).from(clients).where(and(eq(clients.trainerId, t.id), eq(clients.archived, false))).orderBy(asc(clients.name)),
    db.select({ name: exercises.name, equipment: exercises.equipment }).from(exercises).where(eq(exercises.trainerId, t.id)),
    db.select({ n: count() }).from(aiGenerations).where(and(eq(aiGenerations.trainerId, t.id), gt(aiGenerations.createdAt, new Date(Date.now() - 30 * 86_400_000)))),
  ]);
  const catalog = [...new Map([...CATALOG, ...own].map((e) => [e.name, { name: e.name, equipment: e.equipment }])).values()];
  return { clients: people, catalog, ai: { ready: aiConfigured(), left: Math.max(0, t.access.aiPerMonth - n) } };
}
