import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { logWeight } from "@/actions/portal";
import { ActionForm } from "@/components/form";
import { Field, PageHead } from "@/components/ui";
import { WeightChart } from "@/components/weight-chart";
import { getDb } from "@/db";
import { measurements } from "@/db/schema";
import { requireClient } from "@/lib/auth";
import { fmtDay } from "@/lib/dates";

export const metadata: Metadata = { title: "Progressi" };
export default async function Page() {
  const { client } = await requireClient();
  if (!client) return null;
  const body = await (await getDb()).select().from(measurements).where(eq(measurements.clientId, client.id)).orderBy(asc(measurements.date));
  return (
    <>
      <PageHead title="Progressi" />
      <section className="card grid gap-5"><WeightChart points={body} />
        <ActionForm action={logWeight} submit="Registra peso" resetOnOk className="grid max-w-xs gap-3"><Field label="Peso di oggi, kg"><input className="input" name="weightKg" inputMode="decimal" required /></Field></ActionForm>
        {body.length > 0 && <ul className="rows tabular-nums">{body.toReversed().slice(0, 20).map((m) => <li key={m.id} className="flex flex-wrap justify-between gap-x-4 py-2"><span>{fmtDay(m.date)}</span><span>{m.bodyFat !== null && `massa grassa ${m.bodyFat.toLocaleString("it-IT")}%, `}{m.waistCm !== null && `vita ${m.waistCm.toLocaleString("it-IT")} cm, `}<strong>{m.weightKg.toLocaleString("it-IT")} kg</strong></span></li>)}</ul>}
      </section>
    </>
  );
}
