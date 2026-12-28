import type { Metadata } from "next";
import { logWeight } from "@/actions/portal";
import { ActionForm } from "@/components/form";
import { LinkStatus } from "@/components/link-status";
import { StatsView } from "@/components/stats-view";
import { Empty, Field, PageHead } from "@/components/ui";
import { requireClient } from "@/lib/auth";
import { clientStats } from "@/lib/client-data";
import { fmtDay } from "@/lib/dates";

export const metadata: Metadata = { title: "Progressi" };
export default async function Page() {
  const { client } = await requireClient();
  if (!client) return <LinkStatus />;
  const { body, stats, planned } = await clientStats(client);
  return (
    <>
      <PageHead title="Progressi" sub="Il tuo trainer vede gli stessi dati, in tempo reale." />
      <StatsView stats={stats} planned={planned} weight={body} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="card grid gap-4"><h2>Registra le misure di oggi</h2>
          <ActionForm action={logWeight} submit="Registra misura" resetOnOk><div className="grid gap-3 sm:grid-cols-3">
            <Field label="Peso, kg"><input className="input" name="weightKg" inputMode="decimal" required /></Field>
            <Field label="Massa grassa, %"><input className="input" name="bodyFat" inputMode="decimal" /></Field>
            <Field label="Vita, cm"><input className="input" name="waistCm" inputMode="decimal" /></Field></div></ActionForm></section>
        <section className="card"><h2>Ultime misure</h2>
          {body.length ? <ul className="rows tabular-nums">{body.toReversed().slice(0, 12).map((m) => <li key={m.id} className="flex flex-wrap justify-between gap-x-4 py-2.5"><span>{fmtDay(m.date)}</span><span>{m.bodyFat !== null && `grassa ${m.bodyFat.toLocaleString("it-IT")}%, `}{m.waistCm !== null && `vita ${m.waistCm.toLocaleString("it-IT")} cm, `}<strong>{m.weightKg.toLocaleString("it-IT")} kg</strong></span></li>)}</ul> : <Empty>Nessuna misura registrata.</Empty>}</section>
      </div>
    </>
  );
}
