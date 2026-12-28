import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { createExercise, deleteExercise } from "@/actions/programs";
import { ActionForm, RowButton } from "@/components/form";
import { Empty, Field, PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { exercises } from "@/db/schema";
import { requireTrainer } from "@/lib/auth";
import { CATALOG, EQUIPMENT, MUSCLES } from "@/lib/catalog";

export const metadata: Metadata = { title: "Esercizi" };
export default async function Page() {
  const t = await requireTrainer();
  const own = await (await getDb()).select().from(exercises).where(eq(exercises.trainerId, t.id)).orderBy(asc(exercises.name));
  return (
    <>
      <PageHead title="Esercizi" sub="I suggerimenti mentre componi una scheda. Il video compare al cliente durante l'allenamento." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="card"><h2>I tuoi esercizi</h2>
          {own.length ? <ul className="rows">{own.map((e) => <li key={e.id} className="flex items-center justify-between gap-3 py-2"><span><strong>{e.name}</strong> <span className="text-sm text-muted">{e.muscle}, {e.equipment.toLowerCase()}{e.videoUrl && ", con video"}</span></span><form action={deleteExercise.bind(null, e.id)}><RowButton confirm={`Eliminare ${e.name}? Le schede già create non cambiano.`}>Elimina</RowButton></form></li>)}</ul> : <Empty>Aggiungi le tue varianti. Con lo stesso nome di un esercizio base puoi collegargli un video.</Empty>}
        </section>
        <section className="card grid gap-4"><h2>Aggiungi esercizio</h2>
          <ActionForm action={createExercise} submit="Aggiungi" resetOnOk>
            <Field label="Nome"><input className="input" name="name" required maxLength={120} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Gruppo muscolare"><select className="input" name="muscle">{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select></Field>
              <Field label="Attrezzo"><select className="input" name="equipment">{EQUIPMENT.map((m) => <option key={m}>{m}</option>)}</select></Field>
            </div>
            <Field label="Link al video" hint="Facoltativo, deve iniziare con https"><input className="input" name="videoUrl" type="url" /></Field>
          </ActionForm>
        </section>
      </div>
      <section className="card"><h2>Esercizi base</h2>
        <dl className="mt-2 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{MUSCLES.map((m) => <div key={m}><dt className="font-bold">{m}</dt>{CATALOG.filter((e) => e.muscle === m).map((e) => <dd key={e.name} className="text-muted">{e.name}</dd>)}</div>)}</dl>
      </section>
    </>
  );
}
