import Link from "next/link";
import { Shell } from "@/components/ui";
import { requireTrainer } from "@/lib/auth";
import { unreadFor } from "@/lib/chat";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const t = await requireTrainer();
  const unread = await unreadFor(t);
  const a = t.access;
  const banner = a.kind === "trial" && (
    <p className={`no-print px-4 py-2 text-center text-sm ${a.canWrite ? "bg-blue-soft" : "bg-red text-white"}`}>
      {a.canWrite ? `Prova gratuita: ${a.daysLeft === 1 ? "ultimo giorno" : `${a.daysLeft} giorni`}. ` : "La prova è terminata. Puoi consultare ed esportare i dati, ma non modificarli. "}
      <Link href="/app/abbonamento" className="font-semibold underline">Scegli un piano</Link>
    </p>
  );
  return (
    <Shell home="/app" label="Menu trainer" name={t.name} sub={t.trainer.businessName || "Personal trainer"} banner={banner} items={[
      { href: "/app", text: "Oggi", icon: "oggi" }, { href: "/app/clienti", text: "Clienti", icon: "clienti" },
      { href: "/app/messaggi", text: "Messaggi", icon: "messaggi", badge: unread }, { href: "/app/schede", text: "Schede", icon: "schede" },
      { href: "/app/agenda", text: "Agenda", icon: "agenda" }, { href: "/app/pagamenti", text: "Pagamenti", icon: "pagamenti" },
      { href: "/app/esercizi", text: "Esercizi", icon: "esercizi" }, { href: "/app/abbonamento", text: "Abbonamento", icon: "abbonamento" },
      { href: "/app/impostazioni", text: "Impostazioni", icon: "impostazioni" },
    ]}>
      {children}
    </Shell>
  );
}
