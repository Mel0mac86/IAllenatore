import type { Metadata } from "next";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import Link from "next/link";
import { createAppointments, setAppointmentStatus } from "@/actions/clients";
import { ActionForm, RowButton } from "@/components/form";
import { Empty, Field, PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { appointments, clients } from "@/db/schema";
import { requireTrainer } from "@/lib/auth";
import { addDays, fmtDay, fmtTime, fmtWeekday, fromRomeLocal, isDay, mondayOf, romeDay, today } from "@/lib/dates";

export const metadata: Metadata = { title: "Agenda" };
export default async function Page({ searchParams }: { searchParams: Promise<{ settimana?: string; cliente?: string }> }) {
  const t = await requireTrainer();
  const q = await searchParams;
  const now = today();
  const start = mondayOf(isDay(q.settimana) ? q.settimana : now);
  const db = await getDb();
  const [list, people] = await Promise.all([
    db.select({ a: appointments, name: clients.name }).from(appointments).innerJoin(clients, eq(clients.id, appointments.clientId))
      .where(and(eq(appointments.trainerId, t.id), gte(appointments.startsAt, fromRomeLocal(`${start}T00:00`)), lt(appointments.startsAt, fromRomeLocal(`${addDays(start, 7)}T00:00`)))).orderBy(asc(appointments.startsAt)),
    db.select({ id: clients.id, name: clients.name }).from(clients).where(and(eq(clients.trainerId, t.id), eq(clients.archived, false))).orderBy(asc(clients.name)),
  ]);
  const week = (n: number) => `/app/agenda?settimana=${addDays(start, n)}`;
  return (
    <>
      <PageHead title="Agenda" sub={`Settimana dal ${fmtDay(start)} al ${fmtDay(addDays(start, 6))}`}>
        <Link className="btn-soft" href={week(-7)}>Precedente</Link><Link className="btn-soft" href="/app/agenda">Oggi</Link><Link className="btn-soft" href={week(7)}>Successiva</Link>
      </PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="card rows py-1 sm:py-1">
          {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => {
            const items = list.filter((x) => romeDay(x.a.startsAt) === d);
            return (
              <div key={d} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                <h2 className={`text-base first-letter:uppercase ${d === now ? "text-blue" : ""}`}>{fmtWeekday(d)}{d === now && <span className="sr-only"> (oggi)</span>}</h2>
                {items.length ? <ul className="grid gap-2">{items.map(({ a, name }) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4">
                    <span className={a.status === "cancelled" ? "text-muted line-through" : ""}><strong className="tabular-nums">{fmtTime(a.startsAt)}</strong> <Link className="font-semibold hover:underline" href={`/app/clienti/${a.clientId}`}>{name}</Link> <span className="text-sm text-muted">{a.durationMin} min{a.location && `, ${a.location}`}</span></span>
                    {a.status === "scheduled" ? <span className="flex gap-4"><form action={setAppointmentStatus.bind(null, a.id, "completed")}><RowButton>Svolta</RowButton></form><form action={setAppointmentStatus.bind(null, a.id, "cancelled")}><RowButton>Annulla</RowButton></form></span>
                      : <span className="flex items-center gap-3"><span className="tag">{a.status === "completed" ? "Svolta" : "Annullata"}</span><form action={setAppointmentStatus.bind(null, a.id, "scheduled")}><RowButton>Ripristina</RowButton></form></span>}
                  </li>))}</ul> : <p className="text-muted">Libero</p>}
              </div>);
          })}
        </section>
        <section className="card grid gap-4"><h2>Nuova seduta</h2>
          {people.length ? <ActionForm action={createAppointments} submit="Aggiungi seduta">
            <Field label="Cliente"><select className="input" name="clientId" defaultValue={people.find((p) => p.id === q.cliente)?.id ?? ""} required><option value="" disabled>Scegli cliente</option>{people.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Giorno"><input className="input" type="date" name="day" defaultValue={start > now ? start : now} required /></Field>
              <Field label="Ora"><input className="input" type="time" name="time" defaultValue="18:00" required /></Field>
              <Field label="Durata, minuti"><input className="input" type="number" name="durationMin" defaultValue={60} min={10} max={480} required /></Field>
              <Field label="Ripeti per settimane"><input className="input" type="number" name="weeks" defaultValue={1} min={1} max={26} required /></Field>
            </div>
            <Field label="Luogo"><input className="input" name="location" maxLength={120} /></Field>
          </ActionForm> : <Empty>Aggiungi un cliente per fissare una seduta.</Empty>}
        </section>
      </div>
    </>
  );
}
