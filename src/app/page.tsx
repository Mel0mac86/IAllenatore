import { Check, CheckCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { Barbell, platesText } from "@/components/barbell";
import { ProgressBar } from "@/components/live-workout";
import { Logo } from "@/components/ui";
import { currentUser, homeFor } from "@/lib/auth";
import { PLANS, TRIAL_DAYS } from "@/lib/plans";

const SETS = [["Squat con bilanciere", ["6×100 kg", "6×100 kg", "6×100 kg", ""]], ["Panca piana con bilanciere", ["8×70 kg", "", "", ""]]] as const;
const CHAT = [["client", "Terza serie fatta, il ginocchio non dà fastidio", "18:24"], ["trainer", "Ottimo. Se l'ultima è pulita, la prossima volta saliamo a 102,5", "18:25"]] as const;
const TRAINER = [
  ["Schede con bozza IA", "Parti da obiettivo, livello e limitazioni del cliente. Correggi la proposta, aggiungi i carichi e salva."],
  ["Statistiche in diretta", "Volume, record, costanza e peso si aggiornano mentre il cliente si allena, serie per serie."],
  ["Agenda e pagamenti", "Sedute ricorrenti, quote e scadenze. Vedi subito chi è in ritardo."],
];
const CLIENT = [
  ["Il tuo profilo", "Ti registri, scegli il tuo trainer e indichi obiettivi, livello e infortuni."],
  ["La scheda sul telefono", "Spunti le serie, vedi quali dischi caricare e ritrovi i carichi dell'ultima volta."],
  ["Un messaggio e via", "Scrivi al trainer dall'app, senza mischiare allenamento e messaggi privati."],
];

function Preview() {
  return (
    <div className="grid gap-4 text-ink sm:grid-cols-6" aria-label="Esempio di schermata del trainer" role="group">
      <div className="card grid gap-4 border-0 sm:col-span-6 sm:p-6">
        <div className="flex items-center gap-3"><Avatar name="Luca Ferri" /><span><span className="block font-bold">Luca Ferri</span><span className="flex items-center gap-2 text-sm font-semibold text-green"><span className="live-dot" />In allenamento ora</span></span><span className="ml-auto text-sm font-semibold tabular-nums">4 serie su 8</span></div>
        <ProgressBar done={4} total={8} />
        <ul className="grid gap-3">{SETS.map(([name, sets]) => <li key={name}><span className="font-medium">{name}</span><span className="mt-1 flex flex-wrap gap-1.5">{sets.map((s, i) => <span key={i} className={`rounded-md px-2 py-0.5 text-sm tabular-nums ${s ? "bg-green-soft font-semibold text-green" : "bg-bg text-muted"}`}>{s || `Serie ${i + 1}`}</span>)}</span></li>)}</ul>
      </div>
      <div className="card content-center border-0 sm:col-span-3"><Barbell kg={100} className="w-full" /><p className="mt-1 text-center text-sm text-muted">{platesText(100)}</p></div>
      <div className="card grid content-center gap-2 border-0 bg-bg sm:col-span-3">
        {CHAT.map(([who, body, at]) => <p key={at} className={`max-w-[92%] rounded-2xl px-3 py-2 text-sm ${who === "trainer" ? "justify-self-end rounded-br-md bg-blue text-white" : "justify-self-start rounded-bl-md border border-line bg-white"}`}>{body}<span className={`mt-0.5 flex items-center justify-end gap-1 text-xs ${who === "trainer" ? "text-[#d6e3ff]" : "text-muted"}`}>{at}{who === "trainer" && <CheckCheck size={14} aria-hidden />}</span></p>)}
      </div>
    </div>
  );
}

const Side = ({ title, items, href, cta }: { title: string; items: string[][]; href: string; cta: string }) => (
  <div className="grid content-start gap-6">
    <h2 className="text-2xl sm:text-3xl">{title}</h2>
    <dl className="rows border-y border-line">{items.map(([t, d]) => <div key={t} className="py-4"><dt className="text-lg font-bold">{t}</dt><dd className="mt-1 text-muted">{d}</dd></div>)}</dl>
    <Link href={href} className="btn justify-self-start">{cta}</Link>
  </div>
);

export default async function Home() {
  const user = await currentUser();
  if (user) redirect(homeFor(user.role));
  return (
    <>
      <div className="on-dark bg-navy text-white">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <Logo /><Link href="/login" className="inline-flex min-h-11 items-center rounded-lg border border-[#4a5d7d] px-4 font-semibold hover:bg-navy-soft">Accedi</Link>
        </header>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:pt-16 lg:pb-24">
          <div className="grid gap-6">
            <h1 className="text-4xl leading-[1.06] font-extrabold [font-stretch:115%] sm:text-5xl lg:text-[3.4rem]">Segui ogni cliente, serie per serie.</h1>
            <p className="max-w-[50ch] text-lg text-[#c3cee0]">IAllenatore unisce personal trainer e clienti: schede preparate con l&apos;IA, statistiche in tempo reale e messaggi, in un solo posto.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/registrati/trainer" className="btn min-h-12 px-6 text-lg">Sono un trainer</Link>
              <Link href="/registrati/cliente" className="inline-flex min-h-12 items-center rounded-lg bg-white px-6 text-lg font-semibold text-ink hover:bg-blue-soft">Sono un cliente</Link>
            </div>
            <p className="text-[#c3cee0]">Per i trainer {TRIAL_DAYS} giorni di prova senza carta. Per i clienti è gratis.</p>
          </div>
          <Preview />
        </section>
      </div>
      <main>
        <section className="mx-auto grid max-w-6xl gap-12 bg-transparent px-4 py-16 sm:px-6 md:grid-cols-2 md:gap-16 lg:py-20">
          <Side title="Per il trainer" items={TRAINER} href="/registrati/trainer" cta="Prova gratis" />
          <Side title="Per il cliente" items={CLIENT} href="/registrati/cliente" cta="Crea il tuo profilo" />
        </section>
        <section className="border-t border-line bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <h2 className="text-2xl sm:text-3xl">Prezzi per i trainer</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {Object.entries(PLANS).map(([id, p]) => (
                <div key={id} className={`grid content-start gap-4 rounded-xl p-6 sm:p-8 ${id === "pro" ? "on-dark bg-navy text-white" : "border border-line"}`}>
                  <h3 className="text-xl font-bold">{p.name}</h3>
                  <p><span className="text-5xl font-extrabold">{p.priceEuro} €</span> al mese</p>
                  <ul className="grid gap-2">{[Number.isFinite(p.maxClients) ? `Fino a ${p.maxClients} clienti attivi` : "Clienti illimitati", `${p.aiPerMonth} bozze IA al mese`, "Statistiche in diretta, chat, agenda e pagamenti"].map((x) => <li key={x} className="flex gap-2.5"><Check size={20} aria-hidden className="mt-0.5 shrink-0" />{x}</li>)}</ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
