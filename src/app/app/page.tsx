import { and, asc, count, desc, eq, gte, isNotNull, isNull, lt, max, sum } from "drizzle-orm";
import Link from "next/link";
import { setAppointmentStatus, setPaid } from "@/actions/clients";
import { RowButton } from "@/components/form";
import { Empty, PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { appointments, clients, payments, workoutLogs } from "@/db/schema";
import { requireTrainer } from "@/lib/auth";
import { addDays, fmtDay, fmtTime, fmtWeekday, fromRomeLocal, today } from "@/lib/dates";
import { euro } from "@/lib/money";

export default async function Page() {
  const t = await requireTrainer();
  const db = await getDb();
  const day = today();
  const quietSince = new Date(Date.now() - 7 * 86_400_000);
  const lastLog = max(workoutLogs.performedAt);
  const [todays, late, [collected], [due], active] = await Promise.all([
    db.select({ id: appointments.id, startsAt: appointments.startsAt, durationMin: appointments.durationMin, location: appointments.location, status: appointments.status, clientId: clients.id, name: clients.name })
      .from(appointments).innerJoin(clients, eq(clients.id, appointments.clientId))
      .where(and(eq(appointments.trainerId, t.id), gte(appointments.startsAt, fromRomeLocal(`${day}T00:00`)), lt(appointments.startsAt, fromRomeLocal(`${addDays(day, 1)}T00:00`))))
      .orderBy(asc(appointments.startsAt)),
    db.select({ id: payments.id, amountCents: payments.amountCents, description: payments.description, dueDate: payments.dueDate, clientId: clients.id, name: clients.name })
      .from(payments).innerJoin(clients, eq(clients.id, payments.clientId))
      .where(and(eq(payments.trainerId, t.id), isNull(payments.paidOn), lt(payments.dueDate, day))).orderBy(asc(payments.dueDate)).limit(20),
    db.select({ total: sum(payments.amountCents) }).from(payments).where(and(eq(payments.trainerId, t.id), isNotNull(payments.paidOn), gte(payments.paidOn, `${day.slice(0, 7)}-01`))),
    db.select({ total: sum(payments.amountCents), n: count() }).from(payments).where(and(eq(payments.trainerId, t.id), isNull(payments.paidOn))),
    db.select({ id: clients.id, name: clients.name, userId: clients.userId, createdAt: clients.createdAt, last: lastLog })
      .from(clients).leftJoin(workoutLogs, eq(workoutLogs.clientId, clients.id))
      .where(and(eq(clients.trainerId, t.id), eq(clients.archived, false))).groupBy(clients.id).orderBy(desc(clients.createdAt)),
  ]);
  const quiet = active.filter((c) => c.userId && (c.last ?? c.createdAt) < quietSince);
  const stats: [string, string][] = [["Clienti attivi", String(active.length)], ["Incassato questo mese", euro(Number(collected.total ?? 0))], ["Da incassare", euro(Number(due.total ?? 0))]];
  return (
    <>
      <PageHead title="Oggi" sub={fmtWeekday(day)}><Link href="/app/clienti/nuovo" className="btn">Nuovo cliente</Link></PageHead>
      {!active.length && (
        <section className="card grid gap-3"><h2>Inizia dal primo cliente</h2><p className="text-muted">Inserisci obiettivo e limitazioni, prepara la scheda, poi invialo sul suo portale.</p><Link className="btn justify-self-start" href="/app/clienti/nuovo">Aggiungi un cliente</Link></section>
      )}
      <dl className="card grid gap-4 sm:grid-cols-3">
        {stats.map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="text-2xl font-extrabold">{v}</dd></div>)}
      </dl>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="flex justify-between gap-3"><h2>Sedute di oggi</h2><Link className="btn-text" href="/app/agenda">Agenda</Link></div>
          {todays.length ? (
            <ul className="rows">{todays.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 py-3">
                <span className={a.status === "cancelled" ? "text-muted line-through" : ""}><strong className="tabular-nums">{fmtTime(a.startsAt)}</strong> <Link className="font-semibold hover:underline" href={`/app/clienti/${a.clientId}`}>{a.name}</Link> <span className="text-sm text-muted">{a.durationMin} min{a.location && `, ${a.location}`}</span></span>
                {a.status === "scheduled" ? <form action={setAppointmentStatus.bind(null, a.id, "completed")}><RowButton>Segna svolta</RowButton></form> : <span className="tag">{a.status === "completed" ? "Svolta" : "Annullata"}</span>}
              </li>))}</ul>
          ) : <Empty>Nessuna seduta in programma oggi.</Empty>}
        </section>
        <section className="card">
          <div className="flex justify-between gap-3"><h2>Pagamenti in ritardo</h2><Link className="btn-text" href="/app/pagamenti">Pagamenti</Link></div>
          {late.length ? (
            <ul className="rows">{late.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 py-3">
                <span><Link className="font-semibold hover:underline" href={`/app/clienti/${p.clientId}`}>{p.name}</Link> <strong>{euro(p.amountCents)}</strong> <span className="block text-sm text-muted">{p.description}, scaduto il {fmtDay(p.dueDate)}</span></span>
                <form action={setPaid.bind(null, p.id, true)}><RowButton>Segna pagato</RowButton></form>
              </li>))}</ul>
          ) : <Empty>Nessun pagamento in ritardo.</Empty>}
        </section>
        <section className="card lg:col-span-2">
          <h2>Da ricontattare</h2>
          {quiet.length ? (
            <ul className="rows">{quiet.map((c) => <li key={c.id} className="flex flex-wrap justify-between gap-3 py-3"><Link className="font-semibold hover:underline" href={`/app/clienti/${c.id}`}>{c.name}</Link><span className="text-muted">{c.last ? `Ultimo allenamento il ${fmtDay(c.last)}` : "Non ha ancora registrato allenamenti"}</span></li>)}</ul>
          ) : <Empty>Qui compaiono i clienti con accesso al portale che non registrano allenamenti da 7 giorni.</Empty>}
        </section>
      </div>
    </>
  );
}
