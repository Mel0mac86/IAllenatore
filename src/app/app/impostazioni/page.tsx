import type { Metadata } from "next";
import { changePassword, saveProfile } from "@/actions/auth";
import { ActionForm } from "@/components/form";
import { Field, PageHead } from "@/components/ui";
import { requireTrainer } from "@/lib/auth";

export const metadata: Metadata = { title: "Impostazioni" };
export default async function Page() {
  const t = await requireTrainer();
  return (
    <>
      <PageHead title="Impostazioni" sub={t.email} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="card grid gap-4"><h2>Profilo</h2><ActionForm action={saveProfile} submit="Salva profilo">
          <Field label="Nome e cognome"><input className="input" name="name" defaultValue={t.name} required maxLength={120} /></Field>
          <Field label="Nome dello studio" hint="Lo vedono i clienti nell'invito e nel portale"><input className="input" name="businessName" defaultValue={t.trainer.businessName} maxLength={120} /></Field>
        </ActionForm></section>
        <section className="card grid gap-4"><h2>Password</h2><ActionForm action={changePassword} submit="Cambia password" resetOnOk>
          <Field label="Password attuale"><input className="input" name="current" type="password" autoComplete="current-password" required /></Field>
          <Field label="Nuova password" hint="Almeno 10 caratteri"><input className="input" name="password" type="password" autoComplete="new-password" minLength={10} required /></Field>
        </ActionForm></section>
      </div>
    </>
  );
}
