import type { Metadata } from "next";
import { and, asc, desc, eq, gte } from "drizzle-orm";
import Link from "next/link";
import { addMeasurement, deleteClient, deleteMeasurement, inviteClient, setArchived, updateClient } from "@/actions/clients";
import { setProgramArchived } from "@/actions/programs";
import { ClientFields } from "@/components/client-fields";
import { ActionForm, RowButton } from "@/components/form";
import { LogList } from "@/components/log-list";
import { Empty, Field, PageHead } from "@/components/ui";
import { WeightChart } from "@/components/weight-chart";
import { getDb } from "@/db";
import { appointments, measurements, payments, programs, workoutLogs } from "@/db/schema";
import { ownedClient, requireTrainer } from "@/lib/auth";
import { fmtDay, fmtTime, fmtWeekday, today } from "@/lib/dates";
import { euro } from "@/lib/money";

export const metadata: Metadata = { title: "Cliente" };
const n = (v: number | null, u: string) => (v === null ? "" : `${v.toLocaleString("it-IT")} ${u}`);

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const t = await requireTrainer();
  const c = await ownedClient(t.id, (await params).id);
  const db = await getDb();
  const [plans, logs, body, next, pays] = await Promise.all([
    db.select().from(programs).where(eq(programs.clientId, c.id)).orderBy(asc(programs.archived), desc(programs.updatedAt)),
    db.select().from(workoutLogs).where(eq(workoutLogs.clientId, c.id)).orderBy(desc(workoutLogs.performedAt)).limit(20),
    db.select().from(measurements).where(eq(measurements.clientId, c.id)).orderBy(asc(measurements.date)),
    db.select().from(appointments).where(and(eq(appointments.clientId, c.id), eq(appointments.status, "scheduled"), gte(appointments.startsAt, new Date()))).orderBy(asc(appointments.startsAt)).limit(5),
    db.select().from(payments).where(eq(payments.clientId, c.id)).orderBy(desc(payments.dueDate)).limit(10),
  ]);
  return (
    <>
      <PageHead title={c.name} sub={[c.goal || "Obiettivo da definire", `livello ${c.level}`, c.archived && "archiviato"].filter(Boolean).join(", ")}>
        <Link className="btn" href={`/app/schede/nuova?cliente=${c.id}`}>Nuova scheda</Link>
      </PageHead>
      {c.limitations && <p className="rounded-md border-l-4 border-yellow bg-white p-4"><strong>Limitazioni:</strong> {c.limitations}</p>}
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr] [&>*]:min-w-0">
        <div className="grid gap-6">
          <section className="card"><h2>Schede</h2>
            {plans.length ? <ul className="rows">{plans.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span><Link className="font-semibold hover:underline" href={`/app/schede/${p.id}`}>{p.title}</Link> <span className="text-sm text-muted">{p.days.length === 1 ? "1 giorno" : `${p.days.length} giorni`}, aggiornata il {fmtDay(p.updatedAt)}</span></span>
                <span className="flex items-center gap-3">{p.archived && <span className="tag">Archiviata</span>}<form action={setProgramArchived.bind(null, p.id, !p.archived)}><RowButton>{p.archived ? "Riattiva" : "Archivia"}</RowButton></form></span>
              </li>))}</ul> : <Empty>Nessuna scheda assegnata.</Empty>}
          </section>
          <section className="card"><h2>Allenamenti svolti</h2><LogList logs={logs} empty="Gli allenamenti compaiono qui quando il cliente li registra dal portale." /></section>
          <section className="card grid gap-4"><h2>Misure</h2>
            <WeightChart points={body} />
            {body.length > 0 && <div className="overflow-x-auto"><table className="w-full text-left text-sm tabular-nums"><thead className="text-muted"><tr><th className="py-2 font-medium">Data</th><th className="font-medium">Peso</th><th className="font-medium">Massa grassa</th><th className="font-medium">Vita</th><th><span className="sr-only">Azioni</span></th></tr></thead>
              <tbody className="rows">{body.toReversed().slice(0, 12).map((m) => <tr key={m.id}><td className="pr-3">{fmtDay(m.date)}</td><td className="pr-3">{n(m.weightKg, "kg")}</td><td className="pr-3">{n(m.bodyFat, "%")}</td><td className="pr-3">{n(m.waistCm, "cm")}</td><td className="text-right"><form action={deleteMeasurement.bind(null, c.id, m.id)}><RowButton confirm="Eliminare questa misura?">Elimina</RowButton></form></td></tr>)}</tbody></table></div>}
            <ActionForm action={addMeasurement.bind(null, c.id)} submit="Aggiungi misura" resetOnOk buttonClass="btn-soft justify-self-start">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label="Data"><input className="input" type="date" name="date" defaultValue={today()} max={today()} required /></Field>
                <Field label="Peso, kg"><input className="input" name="weightKg" inputMode="decimal" required /></Field>
                <Field label="Grassa, %"><input className="input" name="bodyFat" inputMode="decimal" /></Field>
                <Field label="Vita, cm"><input className="input" name="waistCm" inputMode="decimal" /></Field>
              </div>
            </ActionForm>
          </section>
        </div>
        <div className="grid gap-6">
          <section className="card grid gap-3"><h2>Portale</h2>
            {c.userId ? <p className="text-muted">{c.name} accede con {c.email}.{c.healthConsentAt && ` Consenso ai dati sulla salute dato il ${fmtDay(c.healthConsentAt)}.`}</p>
              : <><p className="text-muted">Invita il cliente a seguire la scheda e registrare gli allenamenti dal telefono.</p><ActionForm action={inviteClient.bind(null, c.id)} submit={c.inviteTokenHash ? "Crea un nuovo invito" : "Invita al portale"} className="grid gap-3" /></>}
          </section>
          <section className="card"><div className="flex justify-between"><h2>Prossime sedute</h2><Link className="btn-text" href={`/app/agenda?cliente=${c.id}`}>Aggiungi</Link></div>
            {next.length ? <ul className="rows">{next.map((a) => <li key={a.id} className="py-2">{fmtWeekday(a.startsAt)}, {fmtTime(a.startsAt)}</li>)}</ul> : <Empty>Nessuna seduta in programma.</Empty>}</section>
          <section className="card"><div className="flex justify-between"><h2>Pagamenti</h2><Link className="btn-text" href={`/app/pagamenti?cliente=${c.id}`}>Aggiungi</Link></div>
            {pays.length ? <ul className="rows">{pays.map((p) => <li key={p.id} className="flex justify-between gap-3 py-2"><span>{p.description}<span className="block text-sm text-muted">{p.paidOn ? `Pagato il ${fmtDay(p.paidOn)}` : `Scade il ${fmtDay(p.dueDate)}`}</span></span><strong>{euro(p.amountCents)}</strong></li>)}</ul> : <Empty>Nessun pagamento registrato.</Empty>}</section>
          <details className="card"><summary className="cursor-pointer font-bold">Modifica dati</summary><div className="mt-4"><ActionForm action={updateClient.bind(null, c.id)} submit="Salva dati"><ClientFields c={c} /></ActionForm></div></details>
          <details className="card"><summary className="cursor-pointer font-bold">Archivia, esporta, elimina</summary>
            <div className="mt-4 grid gap-5">
              <ActionForm action={setArchived.bind(null, c.id, !c.archived)} submit={c.archived ? "Riattiva cliente" : "Archivia cliente"} className="grid gap-2" buttonClass="btn-soft justify-self-start">
                <p className="text-sm text-muted">Un cliente archiviato non occupa posti nel piano e non accede al portale. I dati restano.</p></ActionForm>
              <a className="btn-soft justify-self-start" href={`/app/clienti/${c.id}/esporta`} download>Esporta i dati</a>
              <ActionForm action={deleteClient.bind(null, c.id)} submit="Elimina per sempre" className="grid gap-2" buttonClass="btn justify-self-start bg-red hover:bg-red">
                <Field label={`Per eliminare tutti i dati scrivi "${c.name}"`}><input className="input" name="confirm" autoComplete="off" required /></Field></ActionForm>
            </div></details>
        </div>
      </div>
    </>
  );
}
