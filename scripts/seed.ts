import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { hashPassword } from "@/lib/crypto";
import { addDays, fromRomeLocal, today } from "@/lib/dates";
import type { ProgramDay } from "@/lib/program";

// Crea account con una password nota: solo sul database locale di sviluppo.
if (process.env.DATABASE_URL) {
  console.error("Il seed demo gira solo sul database locale: togli DATABASE_URL.");
  process.exit(1);
}
const db = await getDb();
const passwordHash = await hashPassword("demo-password");
await db.delete(s.users).where(eq(s.users.email, "trainer@example.com"));
await db.delete(s.users).where(eq(s.users.email, "cliente@example.com"));
const [t] = await db.insert(s.users).values({ role: "trainer", email: "trainer@example.com", name: "Marta Riva", passwordHash }).returning();
await db.insert(s.trainers).values({ userId: t.id, businessName: "Studio Riva", trialEndsAt: new Date(Date.now() + 14 * 86_400_000) });
const [u] = await db.insert(s.users).values({ role: "client", email: "cliente@example.com", name: "Luca Ferri", passwordHash }).returning();
const [c, c2] = await db.insert(s.clients).values([
  { trainerId: t.id, userId: u.id, healthConsentAt: new Date(), name: "Luca Ferri", email: "cliente@example.com", goal: "Aumentare la forza", level: "intermedio", limitations: "Fastidio alla spalla destra sopra la testa" },
  { trainerId: t.id, name: "Sara Conti", email: "sara@example.com", goal: "Tornare in forma dopo una pausa", level: "principiante" },
]).returning();
const ex = (name: string, sets: number, reps: string, loadKg: number | null, restSec: number) => ({ id: crypto.randomUUID(), name, sets, reps, loadKg, restSec, notes: "" });
const days: ProgramDay[] = [
  { id: crypto.randomUUID(), name: "Giorno A", exercises: [ex("Squat con bilanciere", 4, "6", 100, 150), ex("Panca piana con bilanciere", 4, "8", 70, 120), ex("Rematore con manubrio", 3, "10", 26, 90)] },
  { id: crypto.randomUUID(), name: "Giorno B", exercises: [ex("Stacco rumeno", 4, "8", 90, 120), ex("Lat machine", 3, "10", 55, 90), ex("Plank", 3, "40 sec", null, 60)] },
];
const [p] = await db.insert(s.programs).values({ trainerId: t.id, clientId: c.id, title: "Forza, blocco 1", notes: "Aumenta di 2,5 kg quando chiudi tutte le serie.", days }).returning();
await db.insert(s.programs).values({ trainerId: t.id, title: "Total body base", days });
const day = today();
await db.insert(s.workoutLogs).values([9, 5, 2].map((ago, i) => ({
  clientId: c.id, programId: p.id, dayId: days[i % 2].id, title: `${p.title}, ${days[i % 2].name}`, effort: 7, performedAt: new Date(Date.now() - ago * 86_400_000),
  entries: days[i % 2].exercises.map((e) => ({ exerciseId: e.id, name: e.name, sets: Array.from({ length: e.sets }, () => ({ reps: parseInt(e.reps), kg: Math.max(0, (e.loadKg ?? 0) - 5 + i * 2.5) })) })),
})));
await db.insert(s.measurements).values([84.2, 83.6, 83.9, 82.8, 82.1, 81.7].map((weightKg, i) => ({ clientId: c.id, date: addDays(day, -70 + i * 14), weightKg })));
await db.insert(s.appointments).values([[c.id, 0, "18:00"], [c2.id, 0, "19:15"], [c.id, 2, "18:00"]].map(([clientId, d, time]) => ({ trainerId: t.id, clientId: clientId as string, startsAt: fromRomeLocal(`${addDays(day, d as number)}T${time}`), durationMin: 60, location: "Studio" })));
await db.insert(s.payments).values([
  { trainerId: t.id, clientId: c.id, amountCents: 35000, description: "Pacchetto 10 sedute", dueDate: day, paidOn: day },
  { trainerId: t.id, clientId: c2.id, amountCents: 12000, description: "Quota mensile", dueDate: addDays(day, -6) },
]);
console.log("Dati demo pronti. Password per entrambi: demo-password\n  trainer@example.com\n  cliente@example.com");
process.exit(0);
