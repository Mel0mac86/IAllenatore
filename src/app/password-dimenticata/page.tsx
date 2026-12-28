import type { Metadata } from "next";
import Link from "next/link";
import { requestReset } from "@/actions/auth";
import { ActionForm } from "@/components/form";
import { AuthPage, Field } from "@/components/ui";

export const metadata: Metadata = { title: "Password dimenticata" };
export default function Page() {
  return (
    <AuthPage title="Password dimenticata" intro="Ti mandiamo un link per sceglierne una nuova.">
      <ActionForm action={requestReset} submit="Invia il link">
        <Field label="Email"><input className="input" name="email" type="email" autoComplete="email" required /></Field>
      </ActionForm>
      <Link className="btn-text" href="/login">Torna all&apos;accesso</Link>
    </AuthPage>
  );
}
