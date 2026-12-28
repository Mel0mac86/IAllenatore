import type { Metadata } from "next";
import { and, asc, desc, eq, isNotNull, isNull } from "drizzle-orm";
import Link from "next/link";
import { createPayment, deletePayment, setPaid } from "@/actions/clients";
import { ActionForm, RowButton } from "@/components/form";
import { Empty, Field, PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { clients, payments } from "@/db/schema";
import { requireTrainer } from "@/lib/auth";
import { fmtDay, today } from "@/lib/dates";
import { euro } from "@/lib/money";

export const metadata: Metadata = { title: "Pagamenti" };
export default async function Page({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
  const t = await requireTrainer();
  const wanted = (await searchParams).cliente;
  const db = await getDb();
  const base = () => db.select({ p: payments, name: clients.name }).from(payments).innerJoin(clients, eq(clients.id, payments.clientId));
  const [open, paid, people] = await Promise.all([
    base().where(and(eq(payments.trainerId, t.id), isNull(payments.paidOn))).orderBy(asc(payments.dueDate)),
    base().where(and(eq(payments.trainerId, t.id), isNotNull(payments.paidOn))).orderBy(desc(payments.paidOn)).limit(50),
    db.select({ id: clients.id, name: clients.name }).from(clients).where(and(eq(clients.trainerId, t.id), eq(clients.archived, false))).orderBy(asc(clients.name)),
  ]);
  const now = today();
  const row = ({ p, name }: (typeof open)[number]) => (
    <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
      <span><Link className="font-semibold hover:underline" href={`/app/clienti/${p.clientId}`}>{name}</Link> <strong>{euro(p.amountCents)}</strong>
        <span className="block text-sm text-muted">{p.description}, {p.paidOn ? `pagato il ${fmtDay(p.paidOn)}` : <span className={p.dueDate < now ? "font-semibold text-red" : ""}>{p.dueDate < now ? "scaduto" : "scade"} il {fmtDay(p.dueDate)}</span>}</span></span>
      <span className="flex gap-4"><form action={setPaid.bind(null, p.id, !p.paidOn)}><RowButton>{p.paidOn ? "Segna non pagato" : "Segna pagato"}</RowButton></form><form action={deletePayment.bind(null, p.id)}><RowButton confirm="Eliminare questo pagamento?">Elimina</RowButton></form></span>
    </li>
  );
  return (
    <>
      <PageHead title="Pagamenti" sub="Il registro di quanto ti devono i clienti. Non sostituisce fatture e ricevute." />
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="grid gap-6">
          <section className="card"><h2>Da incassare</h2>{open.length ? <ul className="rows">{open.map(row)}</ul> : <Empty>Nessun pagamento in sospeso.</Empty>}</section>
          <section className="card"><h2>Ultimi incassi</h2>{paid.length ? <ul className="rows">{paid.map(row)}</ul> : <Empty>Nessun incasso registrato.</Empty>}</section>
        </div>
        <section className="card grid gap-4"><h2>Nuovo pagamento</h2>
          {people.length ? <ActionForm action={createPayment} submit="Registra pagamento" resetOnOk>
            <Field label="Cliente"><select className="input" name="clientId" defaultValue={people.find((p) => p.id === wanted)?.id ?? ""} required><option value="" disabled>Scegli cliente</option>{people.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Descrizione"><input className="input" name="description" placeholder="Pacchetto 10 sedute" required maxLength={120} /></Field>
            <div className="grid grid-cols-2 gap-3"><Field label="Importo, €"><input className="input" name="amount" inputMode="decimal" required /></Field><Field label="Scadenza"><input className="input" type="date" name="dueDate" defaultValue={now} required /></Field></div>
            <label className="flex items-center gap-3"><input type="checkbox" name="paid" className="size-5" />Già pagato oggi</label>
          </ActionForm> : <Empty>Aggiungi un cliente per registrare un pagamento.</Empty>}
        </section>
      </div>
    </>
  );
}
