import type { Metadata } from "next";
import { and, eq, gt } from "drizzle-orm";
import { acceptInvite } from "@/actions/auth";
import { ActionForm } from "@/components/form";
import { AuthPage, Field } from "@/components/ui";
import { getDb } from "@/db";
import { clients, trainers, users } from "@/db/schema";
import { hashToken } from "@/lib/crypto";

export const metadata: Metadata = { title: "Invito", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = await getDb();
  const [row] = await db.select({ name: clients.name, email: clients.email, trainer: users.name, business: trainers.businessName })
    .from(clients).innerJoin(users, eq(users.id, clients.trainerId)).innerJoin(trainers, eq(trainers.userId, clients.trainerId))
    .where(and(eq(clients.inviteTokenHash, hashToken(token)), gt(clients.inviteExpiresAt, new Date())));
  if (!row) return <AuthPage title="Invito non valido" intro="Il link è scaduto o è già stato usato. Se hai già un account, accedi. Altrimenti chiedi un nuovo invito al tuo trainer."><a className="btn justify-self-start" href="/login">Accedi</a></AuthPage>;
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, row.email));
  const who = row.business || row.trainer;
  return (
    <AuthPage title={`Ciao ${row.name}`} intro={existing ? `${row.trainer} ti ha invitato. Hai già un account con ${row.email}: inserisci la tua password per collegarlo.` : `${row.trainer} ti ha invitato. Scegli una password per accedere con ${row.email}.`}>
      <ActionForm action={acceptInvite.bind(null, token)} submit="Attiva il mio spazio">
        <Field label="Password" hint={existing ? undefined : "Almeno 10 caratteri"}><input className="input" name="password" type="password" autoComplete={existing ? "current-password" : "new-password"} minLength={existing ? undefined : 10} required /></Field>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0" />
          <span>Acconsento a che {who} tratti i miei dati sulla salute (misure, limitazioni fisiche, allenamenti) per seguirmi nell&apos;allenamento, anche con un sistema di IA che prepara bozze di schede senza ricevere nome e contatti. Posso revocare il consenso scrivendo al trainer.</span></label>
      </ActionForm>
    </AuthPage>
  );
}
