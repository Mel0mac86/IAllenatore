import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { changePassword } from "@/actions/auth";
import { saveOwnProfile } from "@/actions/portal";
import { Avatar } from "@/components/avatar";
import { ProfileFields } from "@/components/client-fields";
import { ActionForm } from "@/components/form";
import { LinkStatus } from "@/components/link-status";
import { Field, PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { trainers, users } from "@/db/schema";
import { requireClient } from "@/lib/auth";

export const metadata: Metadata = { title: "Profilo" };
export default async function Page({ searchParams }: { searchParams: Promise<{ benvenuto?: string }> }) {
  const { user, client, request } = await requireClient();
  const c = client ?? request;
  if (!c) return <LinkStatus />;
  const [trainer] = await (await getDb()).select({ name: users.name, businessName: trainers.businessName, city: trainers.city, bio: trainers.bio })
    .from(trainers).innerJoin(users, eq(users.id, trainers.userId)).where(eq(trainers.userId, c.trainerId));
  const status = client ? "Ti segue" : c.link === "pending" ? "Deve ancora confermare" : "Non ha accettato la richiesta";
  return (
    <>
      <PageHead title={user.name} avatar sub={user.email} />
      {(await searchParams).benvenuto && <p role="status" className="notice border-l-green"><strong>Account creato.</strong> Completa il profilo: {trainer.name} lo userà per preparare la tua scheda.</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <section className="card grid gap-4"><h2>Il tuo profilo</h2>
          <ActionForm action={saveOwnProfile} submit="Salva profilo"><div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome e cognome" className="sm:col-span-2"><input className="input" name="name" defaultValue={c.name} required maxLength={120} autoComplete="name" /></Field>
            <ProfileFields c={{ name: c.name, phone: c.phone, goal: c.goal, level: c.level, limitations: c.limitations, birthDate: c.birthDate, heightCm: c.heightCm, weeklyDays: c.weeklyDays }} own /></div></ActionForm></section>
        <div className="grid gap-5">
          <section className="card grid gap-3"><h2>Il tuo trainer</h2>
            <div className="flex items-center gap-3"><Avatar name={trainer.name} className="size-12" /><div><p className="font-semibold">{trainer.name}</p><p className="text-sm text-muted">{[trainer.businessName, trainer.city].filter(Boolean).join(", ")}</p></div></div>
            <p><span className="tag">{status}</span></p>{trainer.bio && <p className="whitespace-pre-line text-muted">{trainer.bio}</p>}
            {client ? <Link className="btn-soft justify-self-start" href="/portale/messaggi">Scrivi un messaggio</Link> : <Link className="btn-soft justify-self-start" href="/portale">Vedi la richiesta</Link>}</section>
          <details className="card"><summary className="cursor-pointer font-bold">Cambia password</summary><div className="mt-4"><ActionForm action={changePassword} submit="Cambia password" resetOnOk>
            <Field label="Password attuale"><input className="input" name="current" type="password" autoComplete="current-password" required /></Field>
            <Field label="Nuova password" hint="Almeno 10 caratteri"><input className="input" name="password" type="password" autoComplete="new-password" minLength={10} required /></Field></ActionForm></div></details>
        </div>
      </div>
    </>
  );
}
