import Link from "next/link";
import { logout } from "@/actions/auth";
import { Nav } from "./nav";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 text-lg font-extrabold [font-stretch:118%]">
      <svg viewBox="0 0 30 24" className="h-6" aria-hidden>
        <rect y="10" width="30" height="4" fill="#14201b" /><rect x="5" y="1" width="5" height="22" rx="1" fill="#c22d25" />
        <rect x="11" y="4" width="4" height="16" rx="1" fill="#1b56c4" /><rect x="16" y="7" width="4" height="10" rx="1" fill="#f0b400" />
      </svg>
      IAllenatore
    </Link>
  );
}

export function Shell({ home, items, label, name, banner, children }: {
  home: string; items: [string, string][]; label: string; name: string; banner?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <>
      <header className="no-print border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 pt-3">
            <Logo href={home} />
            <form action={logout} className="flex min-w-0 items-center gap-4 text-sm">
              <span className="truncate text-muted">{name}</span><button className="btn-text">Esci</button>
            </form>
          </div>
          <Nav items={items} label={label} />
        </div>
      </header>
      {banner}
      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </>
  );
}

export function AuthPage({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-6 px-4 py-10">
      <Logo />
      <div className="card grid gap-5 sm:p-7"><div className="grid gap-2"><h1>{title}</h1>{intro && <p className="text-muted">{intro}</p>}</div>{children}</div>
    </main>
  );
}

export function Field({ label, hint, className = "", children }: { label: string; hint?: string; className?: string; children: React.ReactNode }) {
  return <label className={`field ${className}`}><span>{label}</span>{children}{hint && <span className="font-normal text-muted">{hint}</span>}</label>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-3 text-muted">{children}</p>;
}

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h1>{title}</h1>{sub && <p className="mt-1 text-muted">{sub}</p>}</div>
      <div className="no-print flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
