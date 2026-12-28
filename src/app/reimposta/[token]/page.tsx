import type { Metadata } from "next";
import { resetPassword } from "@/actions/auth";
import { ActionForm } from "@/components/form";
import { AuthPage, Field } from "@/components/ui";

export const metadata: Metadata = { title: "Nuova password", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return (
    <AuthPage title="Scegli una nuova password">
      <ActionForm action={resetPassword.bind(null, (await params).token)} submit="Salva e accedi">
        <Field label="Nuova password" hint="Almeno 10 caratteri"><input className="input" name="password" type="password" autoComplete="new-password" minLength={10} required /></Field>
      </ActionForm>
    </AuthPage>
  );
}
