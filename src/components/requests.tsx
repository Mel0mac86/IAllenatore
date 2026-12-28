import { eq, and, asc } from "drizzle-orm";
import { answerRequest } from "@/actions/clients";
import { getDb } from "@/db";
import { clients } from "@/db/schema";
import { Avatar } from "./avatar";
import { ActionForm } from "./form";

/** Clienti che si sono registrati da soli e aspettano una risposta. */
export async function Requests({ trainerId }: { trainerId: string }) {
  const db = await getDb();
  const [list, mine] = await Promise.all([
    db.select({ id: clients.id, name: clients.name, email: clients.email, goal: clients.goal, message: clients.requestMessage }).from(clients)
      .where(and(eq(clients.trainerId, trainerId), eq(clients.link, "pending"))).orderBy(asc(clients.createdAt)),
    db.select({ email: clients.email, userId: clients.userId }).from(clients).where(and(eq(clients.trainerId, trainerId), eq(clients.link, "active"))),
  ]);
  if (!list.length) return null;
  return (
    <section className="card border-blue/40"><h2>{list.length === 1 ? "Un cliente vuole allenarsi con te" : `${list.length} clienti vogliono allenarsi con te`}</h2>
      <ul className="rows">{list.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
          <Avatar name={r.name} />
          <div className="min-w-0 grow basis-60"><p className="font-semibold">{r.name} <span className="font-normal text-muted">{r.email}</span></p>
            {r.goal && <p className="text-muted">Obiettivo: {r.goal}</p>}{r.message && <p>«{r.message}»</p>}
            {mine.some((m) => m.email === r.email && !m.userId) && <p className="text-sm font-medium">Hai già un cliente con questa email. Per collegarlo alla sua scheda, mandagli l&apos;invito dalla pagina cliente invece di accettare qui.</p>}</div>
          <div className="flex flex-wrap gap-2">
            <ActionForm action={answerRequest.bind(null, r.id, true)} submit="Accetta" className="grid gap-1" />
            <ActionForm action={answerRequest.bind(null, r.id, false)} submit="Rifiuta" className="grid gap-1" buttonClass="btn-soft" />
          </div>
        </li>))}</ul>
    </section>
  );
}
