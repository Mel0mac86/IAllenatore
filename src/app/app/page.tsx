import { and, asc, count, desc, eq, gte, isNotNull, isNull, lt, max, sum } from "drizzle-orm";
import Link from "next/link";
import { setAppointmentStatus, setPaid } from "@/actions/clients";
import { RowButton } from "@/components/form";
import { Avatar } from "@/components/avatar";
import { ProgressBar } from "@/components/live-workout";
import { Requests } from "@/components/requests";
import { Empty, Kpi, PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { appointments, clients, payments, workoutLogs } from "@/db/schema";
import { followedBy, requireTrainer } from "@/lib/auth";
import { liveForTrainer, progressOf } from "@/lib/client-data";
import { addDays, fmtDay, fmtTime, fmtWeekday, fromRomeLocal, mondayOf, romeDay, today } from "@/lib/dates";
import { euro } from "@/lib/money";
import { logVolume } from "@/lib/program";

export default async function Page() {
  const t = await requireTrainer();
  const db = await getDb();
  const day = today();
  const quietSince = new Date(Date.now() - 7 * 86_400_000);
  const lastLog = max(workoutLogs.performedAt);
  const [live, recent, todays, late, [collected], [due], active] = await Promise.all([
    liveForTrainer(t.id),
    db.select({ id: workoutLogs.id, title: workoutLogs.title, at: workoutLogs.performedAt, effort: workoutLogs.effort, entries: workoutLogs.entries, clientId: clients.id, name: clients.name })
      .from(workoutLogs).innerJoin(clients, eq(clients.id, workoutLogs.clientId)).where(followedBy(t.id)).orderBy(desc(workoutLogs.performedAt)).limit(6),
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
      .where(followedBy(t.id)).groupBy(clients.id).orderBy(desc(clients.createdAt)),
  ]);
  const quiet = active.filter((c) => c.userId && (c.last ?? c.createdAt) < quietSince);
  const monday = mondayOf(day);
  const trained = active.filter((c) => c.last && romeDay(c.last) >= monday).length;
  return (
    <>
      <PageHead title="Oggi" sub={<span className="inline-block first-letter:uppercase">{fmtWeekday(day)}</span>}><Link href="/app/clienti/nuovo" className="btn">Nuovo cliente</Link></PageHead>
      <Requests trainerId={t.id} />
      {!active.length && (
        <section className="card grid gap-3"><h2>Inizia dal primo cliente</h2><p className="text-muted">Dai al cliente il tuo codice <strong className="text-ink">{t.trainer.code}</strong>: si registra da solo e ti manda la richiesta. Oppure inseriscilo tu.</p><Link className="btn justify-self-start" href="/app/clienti/nuovo">Aggiungi un cliente</Link></section>
      )}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Kpi label="Clienti attivi" value={active.length} />
        <Kpi label="Allenati questa settimana" value={`${trained} su ${active.length}`} />
        <Kpi label="Incassato questo mese" value={euro(Number(collected.total ?? 0))} />
        <Kpi label="Da incassare" value={euro(Number(due.total ?? 0))} />
      </dl>
      {live.length > 0 && (
        <section className="card border-green/40"><h2 className="flex items-center gap-2.5"><span className="live-dot" />In allenamento ora</h2>
          <ul className="rows">{live.map(({ w, name }) => { const p = progressOf(w.rows); return (
            <li key={w.clientId} className="grid items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[1.3fr_1fr_auto]">
              <span className="flex items-center gap-3"><Avatar name={name} /><span><Link className="font-semibold hover:underline" href={`/app/clienti/${w.clientId}`}>{name}</Link><span className="block text-sm text-muted">{w.title}</span></span></span>
              <ProgressBar {...p} /><span className="text-sm font-semibold tabular-nums">{p.done} serie su {p.total}</span>
            </li>); })}</ul></section>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-2">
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
        <section className="card"><h2>Ultimi allenamenti</h2>
          {recent.length ? <ul className="rows">{recent.map((l) => <li key={l.id} className="flex items-center gap-3 py-3"><Avatar name={l.name} className="size-9 text-xs" /><span className="min-w-0"><Link className="font-semibold hover:underline" href={`/app/clienti/${l.clientId}`}>{l.name}</Link><span className="block text-sm text-muted">{l.title}, {fmtDay(l.at)}</span></span><span className="ml-auto text-right text-sm font-semibold whitespace-nowrap tabular-nums">{Math.round(logVolume(l.entries)).toLocaleString("it-IT", { useGrouping: "always" })} kg</span></li>)}</ul> : <Empty>Compaiono qui appena un cliente termina un allenamento.</Empty>}
        </section>
        <section className="card">
          <h2>Da ricontattare</h2>
          {quiet.length ? (
            <ul className="rows">{quiet.map((c) => <li key={c.id} className="flex flex-wrap justify-between gap-3 py-3"><Link className="font-semibold hover:underline" href={`/app/clienti/${c.id}`}>{c.name}</Link><span className="text-muted">{c.last ? `Ultimo allenamento il ${fmtDay(c.last)}` : "Non ha ancora registrato allenamenti"}</span></li>)}</ul>
          ) : <Empty>Qui compaiono i clienti con accesso al portale che non registrano allenamenti da 7 giorni.</Empty>}
        </section>
      </div>
    </>
  );
}
