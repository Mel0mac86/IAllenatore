import type { Metadata } from "next";
import { openPortal, startCheckout } from "@/actions/billing";
import { ActionForm } from "@/components/form";
import { PageHead } from "@/components/ui";
import { requireTrainer } from "@/lib/auth";
import { fmtDay } from "@/lib/dates";
import { PLANS, type PlanId } from "@/lib/plans";

export const metadata: Metadata = { title: "Abbonamento" };
export default async function Page({ searchParams }: { searchParams: Promise<{ esito?: string }> }) {
  const t = await requireTrainer();
  const paid = t.access.kind === "paid";
  const { currentPeriodEnd: end, cancelAtPeriodEnd, subscriptionStatus } = t.trainer;
  return (
    <>
      <PageHead title="Abbonamento" sub={paid ? `Piano ${t.access.name}${end ? `, ${cancelAtPeriodEnd ? "termina" : "si rinnova"} il ${fmtDay(end)}` : ""}` : t.access.canWrite ? `Prova gratuita fino al ${fmtDay(t.trainer.trialEndsAt)}` : "Prova terminata"} />
      {(await searchParams).esito === "ok" && !paid && <p role="status" className="card">Pagamento ricevuto. L&apos;attivazione arriva di solito in pochi secondi: ricarica la pagina.</p>}
      {subscriptionStatus === "past_due" && <p className="rounded-md border-l-4 border-red bg-white p-4">L&apos;ultimo addebito non è riuscito. Aggiorna il metodo di pagamento per non perdere l&apos;accesso.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {(Object.keys(PLANS) as PlanId[]).map((id) => {
          const p = PLANS[id];
          return (
            <section key={id} className="card grid gap-3 sm:p-7">
              <h2>{p.name}</h2><p><span className="text-3xl font-black">{p.priceEuro} €</span> al mese</p>
              <p className="text-muted">{Number.isFinite(p.maxClients) ? `Fino a ${p.maxClients} clienti attivi` : "Clienti illimitati"} e {p.aiPerMonth} bozze IA al mese.</p>
              {!paid ? <ActionForm action={startCheckout.bind(null, id)} submit={`Scegli ${p.name}`} className="grid gap-2" /> : t.trainer.plan === id && <span className="tag justify-self-start">Piano attuale</span>}
            </section>);
        })}
      </div>
      {t.trainer.stripeCustomerId && <section className="card grid gap-3"><h2>Gestione</h2><p className="text-muted">Cambia piano, aggiorna la carta, scarica le fatture o disdici.</p><ActionForm action={openPortal} submit="Apri il portale pagamenti" className="grid gap-2" buttonClass="btn-soft justify-self-start" /></section>}
    </>
  );
}
