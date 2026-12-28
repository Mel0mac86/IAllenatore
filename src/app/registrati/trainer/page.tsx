import type { Metadata } from "next";
import Link from "next/link";
import { signup } from "@/actions/auth";
import { ActionForm } from "@/components/form";
import { AuthPage, Field } from "@/components/ui";
import { TRIAL_DAYS } from "@/lib/plans";

export const metadata: Metadata = { title: "Account trainer" };
export default function Page() {
  return (
    <AuthPage title="Il tuo account trainer" intro={`${TRIAL_DAYS} giorni gratis, senza carta.`}>
      <ActionForm action={signup} submit="Inizia la prova">
        <Field label="Nome e cognome"><input className="input" name="name" autoComplete="name" required maxLength={120} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Studio o palestra"><input className="input" name="businessName" autoComplete="organization" maxLength={120} /></Field>
          <Field label="Città"><input className="input" name="city" autoComplete="address-level2" maxLength={80} /></Field>
        </div>
        <Field label="Email"><input className="input" name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password" hint="Almeno 10 caratteri"><input className="input" name="password" type="password" autoComplete="new-password" minLength={10} required /></Field>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="listed" className="mt-0.5 size-5 shrink-0" /><span>Fammi trovare dai clienti nella ricerca, con nome, studio e città. Senza questa scelta mi trovano solo con il mio codice.</span></label>
      </ActionForm>
      <p className="flex flex-wrap gap-x-5"><Link className="btn-text" href="/registrati/cliente">Sono un cliente</Link><Link className="btn-text" href="/login">Ho già un account</Link></p>
    </AuthPage>
  );
}
