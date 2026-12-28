"use client";
import { ArrowLeft, Check, CheckCheck, Clock, SendHorizontal } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { MAX_MESSAGE, type ChatMessage, type Role } from "@/lib/chat-types";
import { fmtTime, fmtWeekday, romeDay } from "@/lib/dates";
import { Avatar } from "./avatar";

type Row = ChatMessage & { state?: "sending" | "failed"; error?: string };

export function Chat({ clientId, me, name, sub, back, profile, initial, more: moreInitially, canWrite, blocked }: {
  clientId: string; me: Role; name: string; sub: string; back?: string; profile?: string; initial: ChatMessage[]; more: boolean; canWrite: boolean; blocked?: string;
}) {
  const [rows, setRows] = useState<Row[]>(initial);
  const [more, setMore] = useState(moreInitially);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const heightBefore = useRef<number | null>(null);
  const lastTyping = useRef(0);
  const url = `/api/chat/${clientId}`;

  const post = useCallback((body: object) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), [url]);
  const merge = useCallback((incoming: ChatMessage[]) => setRows((old) => {
    const map = new Map<string, Row>(old.map((r) => [r.id, r]));
    for (const m of incoming) map.set(m.id, m);
    return [...map.values()].sort((a, b) => a.at.localeCompare(b.at));
  }), []);
  const load = useCallback(async (before?: string) => {
    const res = await fetch(before ? `${url}?before=${encodeURIComponent(before)}` : url).catch(() => null);
    if (!res?.ok) return null;
    const data = (await res.json()) as { messages: ChatMessage[]; more: boolean };
    merge(data.messages);
    return data;
  }, [url, merge]);

  useEffect(() => {
    let hide: ReturnType<typeof setTimeout> | undefined;
    const on = (ev: Event) => {
      const e = (ev as CustomEvent<{ type: string; clientId?: string }>).detail;
      if (e.type !== "resync" && e.clientId !== clientId) return;
      if (e.type === "typing") { setTyping(true); clearTimeout(hide); hide = setTimeout(() => setTyping(false), 4000); return; }
      if (e.type === "message") setTyping(false);
      if (e.type !== "data") void load();
    };
    window.addEventListener("live", on);
    return () => { window.removeEventListener("live", on); clearTimeout(hide); };
  }, [clientId, load]);

  // Segna come letti solo i messaggi davvero sullo schermo.
  const unread = rows.some((r) => r.sender !== me && !r.read);
  useEffect(() => {
    const mark = () => {
      if (!unread || document.hidden) return;
      void post({ type: "read" }).then((r) => { if (r.ok) setRows((old) => old.map((m) => (m.sender !== me ? { ...m, read: true } : m))); }).catch(() => {});
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [unread, me, post]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (heightBefore.current !== null) { el.scrollTop += el.scrollHeight - heightBefore.current; heightBefore.current = null; }
    else if (atBottom.current) el.scrollTop = el.scrollHeight;
  }, [rows, typing]);

  const send = async (row: Row) => {
    atBottom.current = true;
    setRows((old) => [...old.filter((r) => r.id !== row.id), { ...row, state: "sending" }]);
    const res = await post({ type: "message", id: row.id, body: row.body }).catch(() => null);
    const error = res?.ok ? undefined : res ? ((await res.json().catch(() => ({}))).error as string) : "Connessione assente.";
    setRows((old) => old.map((r) => (r.id === row.id && r.state === "sending" ? { ...r, state: error ? "failed" : undefined, error } : r)));
  };
  const submit = () => {
    const body = text.trim();
    if (!body) return;
    setText(""); lastTyping.current = 0;
    void send({ id: crypto.randomUUID(), sender: me, body, at: new Date().toISOString(), read: false });
  };

  return (
    <section aria-label={`Conversazione con ${name}`} className="flex min-h-0 flex-1 flex-col bg-white">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        {back && <Link href={back} aria-label="Tutte le conversazioni" className="-ml-2 grid size-10 place-items-center rounded-lg hover:bg-bg md:hidden"><ArrowLeft size={20} aria-hidden /></Link>}
        <Avatar name={name} />
        <div className="min-w-0 flex-1"><h1 className="truncate text-base sm:text-lg">{name}</h1><p className={`truncate text-sm ${typing ? "font-semibold text-green" : "text-muted"}`} aria-live="polite">{typing ? "sta scrivendo…" : sub}</p></div>
        {profile && <Link href={profile} className="btn-text">Vedi profilo</Link>}
      </header>

      <div ref={box} role="log" aria-label="Messaggi" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto bg-bg px-4 py-4" onScroll={(e) => { const el = e.currentTarget; atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; }}>
        {more && <div className="mb-3 text-center"><button type="button" className="btn-text" onClick={async () => { heightBefore.current = box.current!.scrollHeight; const d = await load(rows[0]?.at); if (d) setMore(d.more); else heightBefore.current = null; }}>Mostra messaggi precedenti</button></div>}
        {!rows.length && <p className="mx-auto mt-10 max-w-xs text-center text-muted">Nessun messaggio. Scrivi il primo a {name}.</p>}
        <ol className="grid gap-1">
          {rows.map((m, i) => {
            const at = new Date(m.at), mine = m.sender === me, prev = rows[i - 1];
            const newDay = !prev || romeDay(new Date(prev.at)) !== romeDay(at);
            const joined = !newDay && prev.sender === m.sender;
            return (
              <li key={m.id} className="grid">
                {newDay && <p className="my-3 justify-self-center rounded-md bg-white px-3 py-1 text-xs font-semibold text-muted first-letter:uppercase">{fmtWeekday(at)}</p>}
                <div className={`max-w-[82%] rounded-2xl px-3.5 py-2 sm:max-w-[65%] ${joined ? "" : "mt-2"} ${mine ? "justify-self-end rounded-br-md bg-blue text-white" : "justify-self-start rounded-bl-md border border-line bg-white"}`}>
                  <p className="wrap-anywhere whitespace-pre-wrap"><span className="sr-only">{mine ? "Tu: " : `${name}: `}</span>{m.body}</p>
                  <p className={`mt-0.5 flex items-center justify-end gap-1 text-xs tabular-nums ${mine ? "text-[#d6e3ff]" : "text-muted"}`}>
                    {fmtTime(at)}
                    {mine && !m.state && (m.read ? <CheckCheck size={15} role="img" aria-label="Letto" /> : <Check size={15} role="img" aria-label="Inviato" />)}
                    {m.state === "sending" && <Clock size={13} role="img" aria-label="Invio in corso" />}
                  </p>
                </div>
                {m.state === "failed" && <p className="justify-self-end text-sm font-medium text-red" role="alert">Non inviato. {m.error} <button type="button" className="font-semibold underline" onClick={() => void send(m)}>Riprova</button></p>}
              </li>
            );
          })}
        </ol>
      </div>

      {canWrite ? (
        <form className="flex items-end gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <textarea className="input field-sizing-content max-h-36 min-h-11 resize-none" rows={1} aria-label={`Scrivi a ${name}`} placeholder="Scrivi un messaggio" value={text} maxLength={MAX_MESSAGE}
            onChange={(e) => {
              setText(e.target.value);
              if (e.target.value.trim() && Date.now() - lastTyping.current > 2500) { lastTyping.current = Date.now(); void post({ type: "typing" }).catch(() => {}); }
            }}
            onKeyDown={(e) => {
              // Su telefono Invio va a capo, come nelle altre app di messaggi.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); submit(); }
            }} />
          <button className="btn size-11 shrink-0 px-0" aria-label="Invia" disabled={!text.trim()}><SendHorizontal size={20} aria-hidden /></button>
        </form>
      ) : <p className="border-t border-line p-4 text-center text-muted">{blocked}</p>}
    </section>
  );
}
