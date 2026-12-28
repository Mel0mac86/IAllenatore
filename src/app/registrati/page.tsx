import type { Metadata } from "next";
import Link from "next/link";
import { signup } from "@/actions/auth";
import { ActionForm } from "@/components/form";
import { AuthPage, Field } from "@/components/ui";
import { TRIAL_DAYS } from "@/lib/plans";

export const metadata: Metadata = { title: "Crea un account" };
export default function Page() {
  return (
    <AuthPage title="Crea il tuo account" intro={`${TRIAL_DAYS} giorni gratis, senza carta. Sei un cliente? Usa il link di invito del tuo trainer.`}>
      <ActionForm action={signup} submit="Inizia la prova">
        <Field label="Nome e cognome"><input className="input" name="name" autoComplete="name" required maxLength={120} /></Field>
        <Field label="Email"><input className="input" name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password" hint="Almeno 10 caratteri"><input className="input" name="password" type="password" autoComplete="new-password" minLength={10} required /></Field>
      </ActionForm>
      <Link className="btn-text" href="/login">Ho già un account</Link>
    </AuthPage>
  );
}
