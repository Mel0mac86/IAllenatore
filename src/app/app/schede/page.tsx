import type { Metadata } from "next";
import { and, asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { assignProgram, setProgramArchived } from "@/actions/programs";
import { ActionForm, RowButton } from "@/components/form";
import { Empty, PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { clients, programs } from "@/db/schema";
import { requireTrainer } from "@/lib/auth";
import { fmtDay } from "@/lib/dates";

export const metadata: Metadata = { title: "Schede" };
export default async function Page() {
  const t = await requireTrainer();
  const db = await getDb();
  const [list, people] = await Promise.all([
    db.select({ p: programs, client: clients.name }).from(programs).leftJoin(clients, eq(clients.id, programs.clientId)).where(and(eq(programs.trainerId, t.id), eq(programs.archived, false))).orderBy(desc(programs.updatedAt)),
    db.select({ id: clients.id, name: clients.name }).from(clients).where(and(eq(clients.trainerId, t.id), eq(clients.archived, false))).orderBy(asc(clients.name)),
  ]);
  const models = list.filter((x) => !x.p.clientId), assigned = list.filter((x) => x.p.clientId);
  return (
    <>
      <PageHead title="Schede"><Link href="/app/schede/nuova" className="btn">Nuova scheda</Link></PageHead>
      <section className="card"><h2>Modelli</h2>
        {models.length ? <ul className="rows">{models.map(({ p }) => (
          <li key={p.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
            <span className="grid"><Link className="font-semibold hover:underline" href={`/app/schede/${p.id}`}>{p.title}</Link><span className="text-sm text-muted">{p.days.map((d) => d.name).join(", ")}</span></span>
            <span className="flex flex-wrap items-start gap-4">
              {people.length > 0 && <ActionForm action={assignProgram.bind(null, p.id)} submit="Assegna copia" className="flex flex-wrap items-center gap-2" buttonClass="btn-soft">
                <select name="clientId" className="input w-48" aria-label={`Cliente a cui assegnare ${p.title}`} defaultValue=""><option value="" disabled>Scegli cliente</option>{people.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></ActionForm>}
              <form action={setProgramArchived.bind(null, p.id, true)}><RowButton className="btn-text min-h-11" confirm="Archiviare questo modello? Non comparirà più nell'elenco.">Archivia</RowButton></form>
            </span></li>))}</ul>
          : <Empty>Salva una scheda senza cliente per riusarla con più persone.</Empty>}
      </section>
      <section className="card"><h2>Schede assegnate</h2>
        {assigned.length ? <ul className="rows">{assigned.map(({ p, client }) => <li key={p.id} className="flex flex-wrap justify-between gap-3 py-3"><span><Link className="font-semibold hover:underline" href={`/app/schede/${p.id}`}>{p.title}</Link> per <Link className="hover:underline" href={`/app/clienti/${p.clientId}`}>{client}</Link></span><span className="text-sm text-muted">Aggiornata il {fmtDay(p.updatedAt)}</span></li>)}</ul>
          : <Empty>Nessuna scheda assegnata.</Empty>}
      </section>
    </>
  );
}
