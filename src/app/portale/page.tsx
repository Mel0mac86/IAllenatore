import { and, asc, desc, eq, gte } from "drizzle-orm";
import Link from "next/link";
import { LinkStatus } from "@/components/link-status";
import { Empty, PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { appointments, programs, trainers, users, workoutLogs } from "@/db/schema";
import { requireClient } from "@/lib/auth";
import { fmtDay, fmtTime, fmtWeekday } from "@/lib/dates";

export default async function Page() {
  const { client } = await requireClient();
  if (!client) return <LinkStatus />;
  const db = await getDb();
  const [plans, next, logs, [trainer]] = await Promise.all([
    db.select().from(programs).where(and(eq(programs.clientId, client.id), eq(programs.archived, false))).orderBy(desc(programs.createdAt)),
    db.select().from(appointments).where(and(eq(appointments.clientId, client.id), eq(appointments.status, "scheduled"), gte(appointments.startsAt, new Date()))).orderBy(asc(appointments.startsAt)).limit(3),
    db.select({ dayId: workoutLogs.dayId, programId: workoutLogs.programId, at: workoutLogs.performedAt }).from(workoutLogs).where(eq(workoutLogs.clientId, client.id)).orderBy(desc(workoutLogs.performedAt)).limit(100),
    db.select({ name: users.name, business: trainers.businessName }).from(users).innerJoin(trainers, eq(trainers.userId, users.id)).where(eq(users.id, client.trainerId)),
  ]);
  return (
    <>
      <PageHead title="Il tuo allenamento" sub={`Con ${trainer.name}${trainer.business && `, ${trainer.business}`}`} />
      {next.length > 0 && <section className="card"><h2>Prossime sedute</h2><ul className="rows">{next.map((a) => <li key={a.id} className="py-2"><strong className="inline-block first-letter:uppercase">{fmtWeekday(a.startsAt)}, {fmtTime(a.startsAt)}</strong>{a.location && ` ${a.location}`}</li>)}</ul></section>}
      {plans.length ? plans.map((p) => (
        <section key={p.id} className="card grid gap-3">
          <h2 className="text-xl">{p.title}</h2>{p.notes && <p className="whitespace-pre-line text-muted">{p.notes}</p>}
          <ul className="rows">{p.days.map((d) => {
            const last = logs.find((l) => l.programId === p.id && l.dayId === d.id);
            return (
              <li key={d.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div><h3 className="font-bold">{d.name}</h3><p className="text-muted">{d.exercises.map((e) => e.name).join(", ")}</p><p className="text-sm text-muted">{last ? `Ultima volta il ${fmtDay(last.at)}` : "Mai svolto"}</p></div>
                <Link className="btn" href={`/portale/allenamento/${p.id}/${d.id}`}>Inizia</Link>
              </li>);
          })}</ul>
        </section>)) : <section className="card"><Empty>La tua scheda non è ancora pronta. Comparirà qui appena il trainer la salva.</Empty></section>}
    </>
  );
}
