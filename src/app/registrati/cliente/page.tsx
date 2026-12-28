import type { Metadata } from "next";
import Link from "next/link";
import { signupClient } from "@/actions/auth";
import { searchTrainers } from "@/actions/trainers";
import { ActionForm } from "@/components/form";
import { TrainerPicker } from "@/components/trainer-picker";
import { AuthPage, Field } from "@/components/ui";

export const metadata: Metadata = { title: "Account cliente" };
export default async function Page({ searchParams }: { searchParams: Promise<{ trainer?: string | string[] }> }) {
  const code = String((await searchParams).trainer ?? "");
  const found = /^[A-Za-z0-9]{8}$/.test(code) ? await searchTrainers(code) : [];
  return (
    <AuthPage title="Crea il tuo profilo" intro="Collegati al tuo personal trainer. Per i clienti è gratis.">
      <ActionForm action={signupClient} submit="Crea profilo e invia richiesta">
        <TrainerPicker preset={found.length === 1 ? found[0] : null} />
        <Field label="Nome e cognome"><input className="input" name="name" autoComplete="name" required maxLength={120} /></Field>
        <Field label="Email"><input className="input" name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password" hint="Almeno 10 caratteri"><input className="input" name="password" type="password" autoComplete="new-password" minLength={10} required /></Field>
        <Field label="Messaggio per il trainer" hint="Facoltativo, lo aiuta a riconoscerti"><input className="input" name="message" maxLength={300} /></Field>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0" />
          <span>Acconsento a che il trainer che ho scelto, una volta accettata la richiesta, tratti i miei dati sulla salute (misure, limitazioni fisiche, allenamenti) per seguirmi, anche con un sistema di IA che prepara bozze di schede senza ricevere nome e contatti. Posso revocare il consenso scrivendo al trainer.</span></label>
      </ActionForm>
      <Link className="btn-text" href="/login">Ho già un account</Link>
    </AuthPage>
  );
}
