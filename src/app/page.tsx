import Link from "next/link";
import { redirect } from "next/navigation";
import { Barbell, platesText } from "@/components/barbell";
import { Logo } from "@/components/ui";
import { currentUser, homeFor } from "@/lib/auth";
import { PLANS, TRIAL_DAYS } from "@/lib/plans";

const DEMO = [["Squat con bilanciere", "4 × 6", "100 kg"], ["Panca piana con bilanciere", "4 × 8", "70 kg"], ["Rematore con manubrio", "3 × 10", "26 kg"], ["Plank", "3 × 40 sec", ""]];
const FEATURES = [
  ["Schede", "Componi giorni, serie, carichi e recuperi. Parti da una bozza dell'IA basata su obiettivo, livello e limitazioni, oppure da un tuo modello."],
  ["Portale del cliente", "Il cliente apre la scheda dal telefono, segna ogni serie e vede quali dischi caricare. Tu ritrovi tutto nel suo storico."],
  ["Agenda", "Sedute singole o ricorrenti, settimana per settimana, con luogo e durata."],
  ["Pagamenti", "Pacchetti e quote con la loro scadenza. Vedi subito chi è in ritardo e quanto hai incassato nel mese."],
  ["Progressi", "Peso, massa grassa, girovita e carichi registrati nel tempo, visibili a te e al cliente."],
  ["Dati al sicuro", "Consenso esplicito per i dati sulla salute, esportazione e cancellazione completa di ogni cliente."],
];

export default async function Home() {
  const user = await currentUser();
  if (user) redirect(homeFor(user.role));
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Logo /><Link href="/login" className="btn-soft">Accedi</Link>
      </header>
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-8 pb-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div className="grid gap-6">
            <h1 className="text-4xl leading-[1.05] font-black sm:text-6xl">Meno fogli Excel, più tempo in sala.</h1>
            <p className="max-w-[52ch] text-lg text-muted">IAllenatore è il gestionale per personal trainer. L&apos;IA prepara la bozza della scheda, tu la rifinisci e il cliente la segue dal telefono.</p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/registrati" className="btn px-6 text-lg">Provalo gratis</Link>
              <span className="text-muted">{TRIAL_DAYS} giorni, senza carta di credito</span>
            </div>
          </div>
          <figure className="card sm:p-7">
            <figcaption className="flex items-baseline justify-between gap-3"><span className="text-xl font-extrabold [font-stretch:118%]">Giorno A, forza</span><span className="text-sm text-muted">Esempio di scheda</span></figcaption>
            <Barbell kg={100} className="mt-5 w-full" />
            <p className="mt-2 text-center text-sm text-muted">Squat a 100 kg. {platesText(100)}</p>
            <ul className="rows mt-4">
              {DEMO.map(([n, s, k]) => <li key={n} className="grid grid-cols-[1fr_auto_4rem] gap-3 py-2.5 tabular-nums"><span className="font-semibold">{n}</span><span>{s}</span><span className="text-right">{k}</span></li>)}
            </ul>
          </figure>
        </section>
        <section className="border-y border-line bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="text-2xl sm:text-3xl">Tutto il lavoro intorno all&apos;allenamento</h2>
            <dl className="mt-8 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(([t, d]) => <div key={t}><dt className="text-lg font-bold">{t}</dt><dd className="mt-1 text-muted">{d}</dd></div>)}
            </dl>
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl sm:text-3xl">Prezzi</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {Object.values(PLANS).map((p) => (
              <div key={p.name} className="card grid gap-2 sm:p-7">
                <h3 className="text-xl font-bold">{p.name}</h3>
                <p><span className="text-4xl font-black">{p.priceEuro} €</span> al mese</p>
                <p className="text-muted">{Number.isFinite(p.maxClients) ? `Fino a ${p.maxClients} clienti attivi` : "Clienti illimitati"} e {p.aiPerMonth} bozze IA al mese. Tutte le funzioni incluse.</p>
              </div>
            ))}
          </div>
          <Link href="/registrati" className="btn mt-6">Inizia la prova gratuita</Link>
        </section>
      </main>
    </>
  );
}
