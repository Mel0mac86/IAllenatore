import { and, asc, desc, eq, gte } from "drizzle-orm";
import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { addMeasurement, deleteClient, deleteMeasurement, inviteClient, setArchived, updateClient } from "@/actions/clients";
import { setProgramArchived } from "@/actions/programs";
import { LineChart } from "@/components/charts";
import { ClientFields } from "@/components/client-fields";
import { ActionForm, RowButton } from "@/components/form";
import { LiveWorkout } from "@/components/live-workout";
import { LogList } from "@/components/log-list";
import { StatsView } from "@/components/stats-view";
import { Empty, Field, PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { appointments, payments, programs } from "@/db/schema";
import { ownedClient, requireTrainer } from "@/lib/auth";
import { clientStats, liveOf } from "@/lib/client-data";
import { fmtDay, fmtTime, fmtWeekday, today } from "@/lib/dates";
import { euro } from "@/lib/money";
import { ageFrom } from "@/lib/stats";

export const metadata: Metadata = { title: "Cliente" };
const n = (v: number | null, u: string) => (v === null ? "" : `${v.toLocaleString("it-IT")} ${u}`);
const VIEWS = { statistiche: "Statistiche", schede: "Schede", misure: "Misure", profilo: "Profilo" } as const;

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ vista?: string }> }) {
  const t = await requireTrainer();
  const c = await ownedClient(t.id, (await params).id);
  const wanted = (await searchParams).vista ?? "";
  const view = Object.hasOwn(VIEWS, wanted) ? (wanted as keyof typeof VIEWS) : "statistiche";
  const db = await getDb();
  const [{ logs, body, stats, planned }, live, plans, next, pays] = await Promise.all([
    clientStats(c), liveOf(c.id),
    db.select().from(programs).where(eq(programs.clientId, c.id)).orderBy(asc(programs.archived), desc(programs.updatedAt)),
    db.select().from(appointments).where(and(eq(appointments.clientId, c.id), eq(appointments.status, "scheduled"), gte(appointments.startsAt, new Date()))).orderBy(asc(appointments.startsAt)).limit(5),
    db.select().from(payments).where(eq(payments.clientId, c.id)).orderBy(desc(payments.dueDate)).limit(10),
  ]);
  const about = [c.goal || "Obiettivo da definire", `livello ${c.level}`, c.birthDate && `${ageFrom(c.birthDate, today())} anni`, c.heightCm && `${c.heightCm} cm`, c.archived && "archiviato"].filter(Boolean).join(", ");
  return (
    <>
      <PageHead title={c.name} avatar sub={about}>
        {c.userId && <Link className="btn-soft" href={`/app/messaggi/${c.id}`}><MessageCircle size={18} aria-hidden />Messaggio</Link>}
        <Link className="btn" href={`/app/schede/nuova?cliente=${c.id}`}>Nuova scheda</Link>
      </PageHead>
      {c.limitations && <p className="notice border-l-yellow"><strong>Limitazioni:</strong> {c.limitations}</p>}
      {!c.userId && <section className="card grid gap-3"><h2>Invita {c.name} sul portale</h2><p className="text-muted">Senza accesso non può seguire la scheda, registrare gli allenamenti né scriverti.</p><ActionForm action={inviteClient.bind(null, c.id)} submit={c.inviteTokenHash ? "Crea un nuovo invito" : "Invita al portale"} className="grid gap-3" /></section>}
      {live && <LiveWorkout w={live} />}
      <nav aria-label="Sezioni del cliente" className="flex gap-1 overflow-x-auto border-b border-line">
        {Object.entries(VIEWS).map(([id, label]) => <Link key={id} href={`/app/clienti/${c.id}?vista=${id}`} scroll={false} aria-current={id === view ? "page" : undefined} className="border-b-2 border-transparent px-3 py-2.5 font-semibold whitespace-nowrap text-muted hover:text-ink aria-[current=page]:border-blue aria-[current=page]:text-blue">{label}</Link>)}
      </nav>

      {view === "statistiche" && <>
        <StatsView stats={stats} planned={planned} weight={body} />
        <section className="card"><h2>Allenamenti svolti</h2><LogList logs={logs.slice(0, 20)} empty="Compaiono qui appena il cliente li registra dal telefono." /></section>
      </>}

      {view === "schede" && (
        <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
          <section className="card"><h2>Schede</h2>
            {plans.length ? <ul className="rows">{plans.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span><Link className="font-semibold hover:underline" href={`/app/schede/${p.id}`}>{p.title}</Link> <span className="text-sm text-muted">{p.days.length === 1 ? "1 giorno" : `${p.days.length} giorni`}, aggiornata il {fmtDay(p.updatedAt)}</span></span>
                <span className="flex items-center gap-3">{p.archived && <span className="tag">Archiviata</span>}<form action={setProgramArchived.bind(null, p.id, !p.archived)}><RowButton>{p.archived ? "Riattiva" : "Archivia"}</RowButton></form></span>
              </li>))}</ul> : <Empty>Nessuna scheda assegnata.</Empty>}
          </section>
          <section className="card"><div className="flex items-center justify-between"><h2>Prossime sedute</h2><Link className="btn-text" href={`/app/agenda?cliente=${c.id}`}>Aggiungi</Link></div>
            {next.length ? <ul className="rows">{next.map((a) => <li key={a.id} className="py-2.5 first-letter:uppercase">{fmtWeekday(a.startsAt)}, {fmtTime(a.startsAt)}</li>)}</ul> : <Empty>Nessuna seduta in programma.</Empty>}</section>
        </div>
      )}

      {view === "misure" && (
        <section className="card grid gap-5"><h2>Misure</h2>
          <LineChart label="Peso" points={body.map((m) => ({ date: m.date, value: m.weightKg }))} />
          {body.length > 0 && <div className="overflow-x-auto"><table className="w-full text-left tabular-nums"><thead className="text-sm text-muted"><tr><th className="py-2 font-medium">Data</th><th className="font-medium">Peso</th><th className="font-medium">Massa grassa</th><th className="font-medium">Vita</th><th><span className="sr-only">Azioni</span></th></tr></thead>
            <tbody className="rows">{body.toReversed().slice(0, 30).map((m) => <tr key={m.id}><td className="pr-3">{fmtDay(m.date)}</td><td className="pr-3">{n(m.weightKg, "kg")}</td><td className="pr-3">{n(m.bodyFat, "%")}</td><td className="pr-3">{n(m.waistCm, "cm")}</td><td className="text-right"><form action={deleteMeasurement.bind(null, c.id, m.id)}><RowButton confirm="Eliminare questa misura?">Elimina</RowButton></form></td></tr>)}</tbody></table></div>}
          <ActionForm action={addMeasurement.bind(null, c.id)} submit="Aggiungi misura" resetOnOk buttonClass="btn-soft justify-self-start">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="Data"><input className="input" type="date" name="date" defaultValue={today()} max={today()} required /></Field>
              <Field label="Peso, kg"><input className="input" name="weightKg" inputMode="decimal" required /></Field>
              <Field label="Massa grassa, %"><input className="input" name="bodyFat" inputMode="decimal" /></Field>
              <Field label="Vita, cm"><input className="input" name="waistCm" inputMode="decimal" /></Field>
            </div>
          </ActionForm>
        </section>
      )}

      {view === "profilo" && (
        <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
          <section className="card grid gap-4"><h2>Dati del cliente</h2><ActionForm action={updateClient.bind(null, c.id)} submit="Salva dati"><ClientFields key={[c.name, c.goal, c.level, c.limitations, c.phone, c.birthDate, c.heightCm, c.weeklyDays].join("|")} c={c} /></ActionForm></section>
          <div className="grid gap-5">
            <section className="card"><div className="flex items-center justify-between"><h2>Pagamenti</h2><Link className="btn-text" href={`/app/pagamenti?cliente=${c.id}`}>Aggiungi</Link></div>
              {pays.length ? <ul className="rows">{pays.map((p) => <li key={p.id} className="flex justify-between gap-3 py-2.5"><span>{p.description}<span className="block text-sm text-muted">{p.paidOn ? `Pagato il ${fmtDay(p.paidOn)}` : `Scade il ${fmtDay(p.dueDate)}`}</span></span><strong>{euro(p.amountCents)}</strong></li>)}</ul> : <Empty>Nessun pagamento registrato.</Empty>}</section>
            {c.healthConsentAt && <p className="card text-sm text-muted">Consenso ai dati sulla salute dato il {fmtDay(c.healthConsentAt)}.</p>}
            <details className="card"><summary className="cursor-pointer font-bold">Archivia, esporta, elimina</summary>
              <div className="mt-4 grid gap-5">
                <ActionForm action={setArchived.bind(null, c.id, !c.archived)} submit={c.archived ? "Riattiva cliente" : "Archivia cliente"} className="grid gap-2" buttonClass="btn-soft justify-self-start">
                  <p className="text-sm text-muted">Un cliente archiviato non occupa posti nel piano e non accede al tuo percorso. I dati restano.</p></ActionForm>
                <a className="btn-soft justify-self-start" href={`/app/clienti/${c.id}/esporta`} download>Esporta i dati</a>
                <ActionForm action={deleteClient.bind(null, c.id)} submit="Elimina per sempre" className="grid gap-2" buttonClass="btn justify-self-start bg-red hover:bg-red">
                  <Field label={`Per eliminare tutti i dati, i messaggi e l'accesso al portale, scrivi "${c.name}"`}><input className="input" name="confirm" autoComplete="off" required /></Field></ActionForm>
              </div></details>
          </div>
        </div>
      )}
    </>
  );
}
