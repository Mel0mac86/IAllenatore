"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { fmtDay, fmtTime, romeDay, today } from "@/lib/dates";
import { Avatar } from "./avatar";

type Item = { id: string; name: string; unread: number; last: { body: string; mine: boolean; at: string } | null };

export function ConversationList({ items }: { items: Item[] }) {
  const { id } = useParams<{ id?: string }>();
  const [q, setQ] = useState("");
  const now = today();
  const shown = items.filter((i) => i.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <aside className={`w-full flex-col border-line md:flex md:w-80 md:shrink-0 md:border-r ${id ? "hidden" : "flex"}`}>
      <div className="grid gap-3 border-b border-line p-4"><p role="heading" aria-level={id ? 2 : 1} className="text-xl font-bold">Messaggi</p>
        {items.length > 5 && <input className="input" type="search" aria-label="Cerca un cliente" placeholder="Cerca un cliente" value={q} onChange={(e) => setQ(e.target.value)} />}</div>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {shown.map((c) => {
          const at = c.last && new Date(c.last.at);
          return (
            <li key={c.id}><Link href={`/app/messaggi/${c.id}`} aria-current={c.id === id ? "page" : undefined} className="flex items-center gap-3 px-4 py-3 hover:bg-bg aria-[current=page]:bg-blue-soft">
              <Avatar name={c.name} className="size-11 text-sm" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2"><span className="truncate font-semibold">{c.name}</span>{at && <span className="ml-auto shrink-0 text-xs text-muted">{romeDay(at) === now ? fmtTime(at) : fmtDay(at)}</span>}</span>
                <span className="flex items-center gap-2"><span className={`truncate text-sm ${c.unread ? "font-semibold" : "text-muted"}`}>{c.last ? `${c.last.mine ? "Tu: " : ""}${c.last.body}` : "Nessun messaggio"}</span>
                  {c.unread > 0 && <span className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-blue px-1.5 text-xs font-bold text-white">{c.unread}<span className="sr-only"> da leggere</span></span>}</span>
              </span></Link></li>
          );
        })}
        {!shown.length && <li className="p-4 text-muted">{items.length ? "Nessun cliente con questo nome." : "Qui compaiono i clienti che hanno accesso al portale. Dai loro il tuo codice o mandagli un invito."}</li>}
      </ul>
    </aside>
  );
}
