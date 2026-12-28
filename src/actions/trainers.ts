"use server";
import { and, asc, eq, ilike, or } from "drizzle-orm";
import { getDb } from "@/db";
import { trainers, users } from "@/db/schema";

export type PublicTrainer = { id: string; name: string; businessName: string; city: string; bio: string };
const card = { id: users.id, name: users.name, businessName: trainers.businessName, city: trainers.city, bio: trainers.bio };

/** Pubblica: per nome trova solo chi ha scelto di comparire, con il codice esatto trova chiunque. */
export async function searchTrainers(input: string): Promise<PublicTrainer[]> {
  const q = String(input).trim().slice(0, 80);
  if (q.length < 2) return [];
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const code = q.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return (await getDb()).select(card).from(trainers).innerJoin(users, eq(users.id, trainers.userId))
    .where(or(eq(trainers.code, code), and(eq(trainers.listed, true), or(ilike(users.name, like), ilike(trainers.businessName, like), ilike(trainers.city, like)))))
    .orderBy(asc(users.name)).limit(8);
}
