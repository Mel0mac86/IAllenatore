import type { Metadata } from "next";
import Link from "next/link";
import { login } from "@/actions/auth";
import { ActionForm } from "@/components/form";
import { AuthPage, Field } from "@/components/ui";

export const metadata: Metadata = { title: "Accedi" };
export default function Page() {
  return (
    <AuthPage title="Accedi" intro="Per trainer e clienti.">
      <ActionForm action={login} submit="Accedi">
        <Field label="Email"><input className="input" name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Password"><input className="input" name="password" type="password" autoComplete="current-password" required /></Field>
      </ActionForm>
      <p className="flex flex-wrap gap-x-5"><Link className="btn-text" href="/password-dimenticata">Password dimenticata</Link><Link className="btn-text" href="/registrati">Crea un account trainer</Link></p>
    </AuthPage>
  );
}
