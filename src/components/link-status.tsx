import { eq } from "drizzle-orm";
import Link from "next/link";
import { requestTrainer } from "@/actions/portal";
import { getDb } from "@/db";
import { clients, users } from "@/db/schema";
import { requireClient } from "@/lib/auth";
import { ActionForm } from "./form";
import { TrainerPicker } from "./trainer-picker";
import { Field, PageHead } from "./ui";

/** Al posto delle pagine del percorso finché nessun trainer ha accettato il cliente. */
export async function LinkStatus() {
  const { request } = await requireClient();
  const pending = request?.link === "pending";
  const [trainer] = request ? await (await getDb()).select({ name: users.name }).from(clients).innerJoin(users, eq(users.id, clients.trainerId)).where(eq(clients.id, request.id)) : [];
  const form = (
    <ActionForm action={requestTrainer} submit="Invia richiesta">
      <TrainerPicker preset={null} />
      <Field label="Messaggio per il trainer"><input className="input" name="message" maxLength={300} /></Field>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0" /><span>Acconsento a condividere il mio profilo e i miei dati sulla salute con questo trainer, se accetta la richiesta.</span></label>
    </ActionForm>
  );
  if (pending) return (
    <>
      <PageHead title="Richiesta inviata" sub={`Aspettiamo la conferma di ${trainer.name}.`} />
      <section className="card grid gap-3"><p>Appena {trainer.name} accetta, qui compaiono scheda, progressi e messaggi. La pagina si aggiorna da sola.</p><p>Intanto completa il profilo: servirà per preparare la scheda giusta.</p><Link className="btn justify-self-start" href="/portale/profilo">Completa il profilo</Link></section>
      <details className="card"><summary className="cursor-pointer font-bold">Ho sbagliato trainer</summary><div className="mt-4 max-w-xl">{form}</div></details>
    </>
  );
  return (
    <>
      <PageHead title="Scegli il tuo trainer" sub={request ? `${trainer.name} non ha accettato la richiesta. Puoi sceglierne un altro: il tuo profilo resta salvato.` : "Non hai un percorso attivo. Collegati a un trainer per iniziare."} />
      <section className="card max-w-2xl">{form}</section>
    </>
  );
}
