import type { Metadata } from "next";
import { changePassword, saveProfile } from "@/actions/auth";
import { ActionForm, CopyLink } from "@/components/form";
import { Field, PageHead } from "@/components/ui";
import { requireTrainer } from "@/lib/auth";
import { appUrl } from "@/lib/email";

export const metadata: Metadata = { title: "Impostazioni" };
export default async function Page() {
  const t = await requireTrainer();
  return (
    <>
      <PageHead title="Impostazioni" sub={t.email} />
      <section className="card grid gap-3"><h2>Il tuo codice: <span className="tracking-widest text-blue">{t.trainer.code}</span></h2>
        <p className="text-muted">Dallo ai clienti insieme a questo link. Si registrano da soli e tu confermi la richiesta.</p>
        <div className="max-w-xl"><CopyLink link={`${appUrl()}/registrati/cliente?trainer=${t.trainer.code}`} label="Link per i clienti" /></div></section>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="card grid gap-4"><h2>Profilo</h2><ActionForm action={saveProfile} submit="Salva profilo">
          <Field label="Nome e cognome"><input className="input" name="name" defaultValue={t.name} required maxLength={120} /></Field>
          <Field label="Nome dello studio" ><input className="input" name="businessName" defaultValue={t.trainer.businessName} maxLength={120} /></Field>
          <Field label="Città"><input className="input" name="city" defaultValue={t.trainer.city} maxLength={80} /></Field>
          <Field label="Presentazione" hint="Specializzazioni, qualifiche, metodo. La vedono i tuoi clienti."><textarea className="input" name="bio" rows={3} defaultValue={t.trainer.bio} maxLength={400} /></Field>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="listed" defaultChecked={t.trainer.listed} className="mt-0.5 size-5 shrink-0" /><span>Compari nella ricerca dei clienti con nome, studio, città e presentazione. Se disattivi, ti trovano solo con il codice.</span></label>
        </ActionForm></section>
        <section className="card grid gap-4"><h2>Password</h2><ActionForm action={changePassword} submit="Cambia password" resetOnOk>
          <Field label="Password attuale"><input className="input" name="current" type="password" autoComplete="current-password" required /></Field>
          <Field label="Nuova password" hint="Almeno 10 caratteri"><input className="input" name="password" type="password" autoComplete="new-password" minLength={10} required /></Field>
        </ActionForm></section>
      </div>
    </>
  );
}
