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
for (const email of ["cliente@example.com", "giulia@example.com"]) await db.delete(s.users).where(eq(s.users.email, email));
const [t] = await db.insert(s.users).values({ role: "trainer", email: "trainer@example.com", name: "Marta Riva", passwordHash }).returning();
await db.insert(s.trainers).values({ userId: t.id, code: "RIVA2345", listed: true, businessName: "Studio Riva", city: "Bologna", bio: "Forza e ricomposizione corporea. Laurea in Scienze motorie.", trialEndsAt: new Date(Date.now() + 14 * 86_400_000) });
const [u] = await db.insert(s.users).values({ role: "client", email: "cliente@example.com", name: "Luca Ferri", passwordHash }).returning();
const [c, c2] = await db.insert(s.clients).values([
  { trainerId: t.id, userId: u.id, healthConsentAt: new Date(), name: "Luca Ferri", email: "cliente@example.com", goal: "Aumentare la forza", level: "intermedio", birthDate: "1991-04-12", heightCm: 178, weeklyDays: 3, limitations: "Fastidio alla spalla destra sopra la testa" },
  { trainerId: t.id, name: "Sara Conti", email: "sara@example.com", goal: "Tornare in forma dopo una pausa", level: "principiante" },
]).returning();
const [g] = await db.insert(s.users).values({ role: "client", email: "giulia@example.com", name: "Giulia Neri", passwordHash }).returning();
await db.insert(s.clients).values({ trainerId: t.id, userId: g.id, link: "pending", healthConsentAt: new Date(), name: "Giulia Neri", email: "giulia@example.com", goal: "Preparare una mezza maratona", requestMessage: "Ci siamo conosciute in palestra martedì" });
const ex = (name: string, sets: number, reps: string, loadKg: number | null, restSec: number) => ({ id: crypto.randomUUID(), name, sets, reps, loadKg, restSec, notes: "" });
const days: ProgramDay[] = [
  { id: crypto.randomUUID(), name: "Giorno A", exercises: [ex("Squat con bilanciere", 4, "6", 100, 150), ex("Panca piana con bilanciere", 4, "8", 70, 120), ex("Rematore con manubrio", 3, "10", 26, 90)] },
  { id: crypto.randomUUID(), name: "Giorno B", exercises: [ex("Stacco rumeno", 4, "8", 90, 120), ex("Lat machine", 3, "10", 55, 90), ex("Plank", 3, "40 sec", null, 60)] },
];
const [p] = await db.insert(s.programs).values({ trainerId: t.id, clientId: c.id, title: "Forza, blocco 1", notes: "Aumenta di 2,5 kg quando chiudi tutte le serie.", days }).returning();
await db.insert(s.programs).values({ trainerId: t.id, title: "Total body base", days });
const day = today();
const agos = [81, 78, 74, 71, 67, 64, 60, 57, 50, 46, 43, 39, 36, 32, 29, 25, 22, 18, 15, 11, 9, 7, 4, 2];
await db.insert(s.workoutLogs).values(agos.map((ago, i) => ({
  clientId: c.id, programId: p.id, dayId: days[i % 2].id, title: `${p.title}, ${days[i % 2].name}`, effort: 6 + (i % 3), performedAt: new Date(Date.now() - ago * 86_400_000),
  entries: days[i % 2].exercises.map((e) => ({ exerciseId: e.id, name: e.name, sets: Array.from({ length: e.sets }, () => ({ reps: parseInt(e.reps), kg: e.loadKg ? e.loadKg - 2.5 * Math.ceil((agos.length - i) / 4) : 0 })) })),
})));
const min = (n: number) => new Date(Date.now() - n * 60_000);
await db.insert(s.liveWorkouts).values({
  clientId: c.id, programId: p.id, dayId: days[0].id, title: `${p.title}, ${days[0].name}`, exercises: days[0].exercises.map(({ id, name }) => ({ id, name })), startedAt: min(24), updatedAt: new Date(),
  rows: Object.fromEntries(days[0].exercises.map((e, x) => [e.id, Array.from({ length: e.sets }, (_, i) => ({ reps: e.reps, kg: String(e.loadKg ?? ""), done: x === 0 || (x === 1 && i === 0) }))])),
});
await db.insert(s.messages).values(([
  ["client", 1500, "Ciao Marta, ieri la spalla mi ha dato un po' fastidio sulla panca"], ["trainer", 1490, "Grazie che me lo dici. Domani riduci di 5 kg e tieni i gomiti più vicini al busto"],
  ["client", 1488, "Perfetto, provo così"], ["client", 12, "Squat finito, 100 kg senza problemi"], ["trainer", 10, "Grande! La prossima volta saliamo a 102,5"], ["client", 3, "Volentieri 💪 inizio la panca"],
] as const).map(([sender, ago, body]) => ({ id: crypto.randomUUID(), clientId: c.id, sender, body, createdAt: min(ago), readAt: ago > 5 ? min(ago - 1) : null })));
await db.insert(s.measurements).values([84.2, 83.6, 83.9, 82.8, 82.1, 81.7].map((weightKg, i) => ({ clientId: c.id, date: addDays(day, -70 + i * 14), weightKg })));
await db.insert(s.appointments).values([[c.id, 0, "18:00"], [c2.id, 0, "19:15"], [c.id, 2, "18:00"]].map(([clientId, d, time]) => ({ trainerId: t.id, clientId: clientId as string, startsAt: fromRomeLocal(`${addDays(day, d as number)}T${time}`), durationMin: 60, location: "Studio" })));
await db.insert(s.payments).values([
  { trainerId: t.id, clientId: c.id, amountCents: 35000, description: "Pacchetto 10 sedute", dueDate: day, paidOn: day },
  { trainerId: t.id, clientId: c2.id, amountCents: 12000, description: "Quota mensile", dueDate: addDays(day, -6) },
]);
console.log("Dati demo pronti. Password per tutti: demo-password\n  trainer@example.com\n  cliente@example.com\n  giulia@example.com (richiesta in attesa)");
process.exit(0);
