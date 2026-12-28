import { LogOut } from "lucide-react";
import Link from "next/link";
import { logout } from "@/actions/auth";
import { Avatar } from "./avatar";
import { Barbell } from "./barbell";
import { Live } from "./live";
import { BottomNav, SideNav, type NavItem } from "./nav";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 text-lg font-extrabold [font-stretch:115%]">
      <svg viewBox="0 0 30 24" className="h-6" aria-hidden>
        <rect y="10" width="30" height="4" fill="currentColor" /><rect x="5" y="1" width="5" height="22" rx="1.5" fill="#d8392f" />
        <rect x="11" y="4" width="4" height="16" rx="1.5" fill="#3f7df0" /><rect x="16" y="7" width="4" height="10" rx="1.5" fill="#f0b400" />
      </svg>
      IAllenatore
    </Link>
  );
}

export function Shell({ home, items, label, name, sub, banner, children }: {
  home: string; items: NavItem[]; label: string; name: string; sub: string; banner?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="lg:pl-64">
      <Live />
      <aside className="on-dark no-print fixed inset-y-0 left-0 hidden w-64 flex-col gap-8 overflow-y-auto bg-navy p-4 text-white lg:flex">
        <div className="px-3 pt-2"><Logo href={home} /></div>
        <SideNav items={items} label={label} />
        <div className="mt-auto flex items-center gap-3 border-t border-navy-soft pt-4">
          <Avatar name={name} className="size-9 text-xs" />
          <span className="min-w-0 text-sm"><span className="block truncate font-semibold">{name}</span><span className="block truncate text-[#b9c5d8]">{sub}</span></span>
          <form action={logout} className="ml-auto"><button className="grid size-10 place-items-center rounded-lg text-[#b9c5d8] hover:bg-navy-soft hover:text-white" aria-label="Esci" title="Esci"><LogOut size={18} aria-hidden /></button></form>
        </div>
      </aside>
      <header className="on-dark no-print flex h-14 items-center justify-between bg-navy px-4 text-white lg:hidden">
        <Logo href={home} />
        <form action={logout}><button className="flex min-h-11 items-center gap-2 text-sm font-semibold text-[#b9c5d8]"><LogOut size={18} aria-hidden />Esci</button></form>
      </header>
      {banner}
      <main className="mx-auto grid max-w-6xl gap-5 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      <BottomNav items={items} label={label} />
    </div>
  );
}

export function AuthPage({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <main className="grid content-center bg-white px-5 py-10 sm:px-10">
        <div className="mx-auto grid w-full max-w-md gap-8"><Logo />
        <div className="grid gap-6"><div className="grid gap-2"><h1 className="sm:text-3xl">{title}</h1>{intro && <p className="text-muted">{intro}</p>}</div>{children}</div></div>
      </main>
      <aside className="hidden content-center gap-8 bg-navy p-14 text-white lg:grid">
        <Barbell kg={140} className="w-full max-w-lg" />
        <p className="max-w-[24ch] text-3xl leading-tight font-bold [font-stretch:112%]">La scheda, i progressi e i messaggi tra trainer e cliente, nello stesso posto.</p>
      </aside>
    </div>
  );
}

export function Field({ label, hint, className = "", children }: { label: string; hint?: string; className?: string; children: React.ReactNode }) {
  return <label className={`field ${className}`}><span>{label}</span>{children}{hint && <span className="font-normal text-muted">{hint}</span>}</label>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-3 text-muted">{children}</p>;
}

export function PageHead({ title, sub, avatar, children }: { title: string; sub?: React.ReactNode; avatar?: boolean; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">{avatar && <Avatar name={title} className="size-14 text-lg" />}<div className="min-w-0"><h1>{title}</h1>{sub && <p className="mt-0.5 text-muted">{sub}</p>}</div></div>
      {children && <div className="no-print flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Kpi({ label, value, note, good }: { label: string; value: React.ReactNode; note?: React.ReactNode; good?: boolean }) {
  return <div className="card content-start"><dt className="text-sm font-medium text-muted">{label}</dt><dd className="mt-1 text-2xl font-bold tracking-tight [font-stretch:108%]">{value}</dd>{note && <dd className={`mt-0.5 text-sm ${good ? "font-semibold text-green" : "text-muted"}`}>{note}</dd>}</div>;
}
