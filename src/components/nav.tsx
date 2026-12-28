"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function Nav({ items, label }: { items: [href: string, label: string][]; label: string }) {
  const path = usePathname();
  const active = items.map(([h]) => h).filter((h) => path === h || path.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0];
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    // Su telefono il menu scorre: porta in vista la voce attiva.
    const nav = ref.current, el = nav?.querySelector<HTMLElement>("[aria-current=page]");
    if (nav && el) nav.scrollLeft = el.offsetLeft - nav.offsetLeft - (nav.clientWidth - el.offsetWidth) / 2;
  }, [active]);
  return (
    <nav ref={ref} aria-label={label} className="flex gap-1 overflow-x-auto">
      {items.map(([href, text]) => (
        <Link key={href} href={href} aria-current={href === active ? "page" : undefined}
          className="border-b-3 border-transparent px-3 py-2.5 font-semibold whitespace-nowrap text-muted hover:text-ink aria-[current=page]:border-blue aria-[current=page]:text-ink">
          {text}
        </Link>
      ))}
    </nav>
  );
}
