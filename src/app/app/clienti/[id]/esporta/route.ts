import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { appointments, measurements, messages, payments, programs, workoutLogs } from "@/db/schema";
import { ownedClient, requireTrainer } from "@/lib/auth";

/** Tutti i dati di un cliente in JSON (diritto di accesso e portabilità). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const t = await requireTrainer();
  const { inviteTokenHash: _hash, trainerId: _trainer, userId: _user, ...cliente } = await ownedClient(t.id, (await params).id);
  const db = await getDb();
  const [misure, schede, allenamenti, sedute, pagamenti, messaggi] = await Promise.all([
    db.select().from(measurements).where(eq(measurements.clientId, cliente.id)),
    db.select().from(programs).where(eq(programs.clientId, cliente.id)),
    db.select().from(workoutLogs).where(eq(workoutLogs.clientId, cliente.id)),
    db.select().from(appointments).where(eq(appointments.clientId, cliente.id)),
    db.select().from(payments).where(eq(payments.clientId, cliente.id)),
    db.select().from(messages).where(eq(messages.clientId, cliente.id)),
  ]);
  return new Response(JSON.stringify({ cliente, misure, schede, allenamenti, sedute, pagamenti, messaggi }, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="cliente-${cliente.id}.json"`, "Cache-Control": "no-store" },
  });
}
