import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { LogList } from "@/components/log-list";
import { LinkStatus } from "@/components/link-status";
import { PageHead } from "@/components/ui";
import { getDb } from "@/db";
import { workoutLogs } from "@/db/schema";
import { requireClient } from "@/lib/auth";

export const metadata: Metadata = { title: "Storico" };
export default async function Page({ searchParams }: { searchParams: Promise<{ salvato?: string }> }) {
  const { client } = await requireClient();
  if (!client) return <LinkStatus />;
  const logs = await (await getDb()).select().from(workoutLogs).where(eq(workoutLogs.clientId, client.id)).orderBy(desc(workoutLogs.performedAt)).limit(100);
  return (
    <>
      <PageHead title="Storico" />
      {(await searchParams).salvato && <p role="status" className="notice border-l-green font-semibold">Allenamento salvato. Il tuo trainer può già vederlo.</p>}
      <section className="card"><LogList logs={logs} empty="Non hai ancora registrato allenamenti." /></section>
    </>
  );
}
