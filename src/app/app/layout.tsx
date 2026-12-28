import Link from "next/link";
import { Shell } from "@/components/ui";
import { requireTrainer } from "@/lib/auth";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const t = await requireTrainer();
  const a = t.access;
  const banner = a.kind === "trial" && (
    <p className={`no-print px-4 py-2 text-center text-sm ${a.canWrite ? "bg-[#e6edfa]" : "bg-red text-white"}`}>
      {a.canWrite ? `Prova gratuita: ${a.daysLeft === 1 ? "ultimo giorno" : `${a.daysLeft} giorni rimasti`}. ` : "La prova è terminata. Puoi consultare ed esportare i dati, ma non modificarli. "}
      <Link href="/app/abbonamento" className="font-semibold underline">Scegli un piano</Link>
    </p>
  );
  return (
    <Shell home="/app" label="Menu trainer" name={t.name} banner={banner} items={[["/app", "Oggi"], ["/app/clienti", "Clienti"], ["/app/schede", "Schede"], ["/app/agenda", "Agenda"], ["/app/pagamenti", "Pagamenti"], ["/app/esercizi", "Esercizi"], ["/app/abbonamento", "Abbonamento"], ["/app/impostazioni", "Impostazioni"]]}>
      {children}
    </Shell>
  );
}
