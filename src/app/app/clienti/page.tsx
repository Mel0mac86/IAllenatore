import type { Metadata } from "next";
import { and, asc, eq } from "drizzle-orm";
import Link from "next/link";
import { Empty, PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { clients } from "@/db/schema";
import { requireTrainer } from "@/lib/auth";

export const metadata: Metadata = { title: "Clienti" };
export default async function Page({ searchParams }: { searchParams: Promise<{ archiviati?: string }> }) {
  const t = await requireTrainer();
  const archived = (await searchParams).archiviati === "1";
  const list = await (await getDb()).select().from(clients).where(and(eq(clients.trainerId, t.id), eq(clients.archived, archived))).orderBy(asc(clients.name));
  return (
    <>
      <PageHead title={archived ? "Clienti archiviati" : "Clienti"} sub={!archived && Number.isFinite(t.access.maxClients) ? `${list.length} su ${t.access.maxClients} attivi` : undefined}>
        <Link className="btn-soft" href={archived ? "/app/clienti" : "/app/clienti?archiviati=1"}>{archived ? "Clienti attivi" : "Archiviati"}</Link>
        <Link className="btn" href="/app/clienti/nuovo">Nuovo cliente</Link>
      </PageHead>
      <section className="card">
        {list.length ? (
          <ul className="rows">{list.map((c) => (
            <li key={c.id}><Link href={`/app/clienti/${c.id}`} className="grid gap-1 py-3 hover:underline sm:grid-cols-[1fr_1.5fr_auto] sm:items-center sm:gap-4">
              <strong>{c.name}</strong><span className="text-muted">{c.goal || "Obiettivo da definire"}</span>
              <span className="tag justify-self-start">{c.userId ? "Sul portale" : c.inviteTokenHash ? "Invitato" : "Senza accesso"}</span>
            </Link></li>))}</ul>
        ) : <Empty>{archived ? "Nessun cliente archiviato." : "Non hai ancora clienti. Aggiungi il primo per preparare la sua scheda."}</Empty>}
      </section>
    </>
  );
}
