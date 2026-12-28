import { ChevronRight, ClipboardList, Dumbbell } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthPage } from "@/components/ui";
import { TRIAL_DAYS } from "@/lib/plans";

export const metadata: Metadata = { title: "Crea un account" };
const ROLES = [
  { href: "/registrati/trainer", Icon: ClipboardList, title: "Sono un personal trainer", text: `Gestisci clienti e schede. ${TRIAL_DAYS} giorni gratis.` },
  { href: "/registrati/cliente", Icon: Dumbbell, title: "Sono un cliente", text: "Crea il tuo profilo e collegati al tuo trainer." },
];
export default function Page() {
  return (
    <AuthPage title="Crea il tuo account" intro="Come userai IAllenatore?">
      <div className="grid gap-3">{ROLES.map(({ href, Icon, title, text }) => <Link key={href} href={href} className="flex items-center gap-4 rounded-xl border border-line p-4 hover:border-blue hover:bg-blue-soft"><Icon size={26} aria-hidden className="shrink-0 text-blue" /><span><span className="block font-bold">{title}</span><span className="text-muted">{text}</span></span><ChevronRight size={20} aria-hidden className="ml-auto shrink-0 text-muted" /></Link>)}</div>
      <Link className="btn-text" href="/login">Ho già un account</Link>
    </AuthPage>
  );
}
