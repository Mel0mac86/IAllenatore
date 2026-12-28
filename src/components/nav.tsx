"use client";
import { CalendarDays, ClipboardList, CreditCard, Dumbbell, History, House, LineChart, Menu, MessageCircle, Settings, Star, UserRound, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const ICONS = { oggi: House, clienti: Users, messaggi: MessageCircle, schede: ClipboardList, agenda: CalendarDays, pagamenti: CreditCard, esercizi: Dumbbell, abbonamento: Star, impostazioni: Settings, progressi: LineChart, storico: History, profilo: UserRound };
export type NavItem = { href: string; text: string; icon: keyof typeof ICONS; badge?: number };

function useActive(items: NavItem[]) {
  const path = usePathname();
  return items.map((i) => i.href).filter((h) => path === h || path.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0];
}
const Badge = ({ n, what }: { n?: number; what: string }) => !n ? null
  : <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-blue px-1.5 text-xs font-bold text-white">{n > 99 ? "99+" : n}<span className="sr-only"> {what}</span></span>;

export function SideNav({ items, label }: { items: NavItem[]; label: string }) {
  const active = useActive(items);
  return (
    <nav aria-label={label} className="grid gap-1">
      {items.map(({ href, text, icon, badge }) => {
        const Icon = ICONS[icon];
        return (
          <Link key={href} href={href} aria-current={href === active ? "page" : undefined}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium text-[#b9c5d8] hover:bg-navy-soft hover:text-white aria-[current=page]:bg-navy-soft aria-[current=page]:font-semibold aria-[current=page]:text-white">
            <Icon size={20} aria-hidden />{text}<Badge n={badge} what="da leggere" />
          </Link>
        );
      })}
    </nav>
  );
}

/** Su telefono: quattro voci in basso, le altre dietro "Altro". */
export function BottomNav({ items, label }: { items: NavItem[]; label: string }) {
  const active = useActive(items);
  const [open, setOpen] = useState(false);
  const main = items.length > 5 ? items.slice(0, 4) : items;
  const rest = items.slice(main.length);
  const cell = "relative grid min-h-16 place-items-center content-center gap-1 text-xs font-medium text-muted aria-[current=page]:font-bold aria-[current=page]:text-blue";
  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      {open && (
        <nav aria-label="Altre pagine" className="grid border-b border-line p-2">
          {rest.map(({ href, text, icon }) => { const Icon = ICONS[icon]; return <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={href === active ? "page" : undefined} className="flex min-h-12 items-center gap-3 rounded-lg px-3 font-medium aria-[current=page]:bg-blue-soft aria-[current=page]:text-blue"><Icon size={20} aria-hidden />{text}</Link>; })}
        </nav>
      )}
      <nav aria-label={label} className="grid auto-cols-fr grid-flow-col">
        {main.map(({ href, text, icon, badge }) => {
          const Icon = ICONS[icon];
          return <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={href === active ? "page" : undefined} className={cell}><Icon size={22} aria-hidden />{text}{!!badge && <span className="absolute top-1.5 left-1/2 ml-1.5"><Badge n={badge} what="da leggere" /></span>}</Link>;
        })}
        {rest.length > 0 && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} aria-current={rest.some((r) => r.href === active) ? "page" : undefined} className={cell}>{open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}Altro</button>}
      </nav>
    </div>
  );
}
