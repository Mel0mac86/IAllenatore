"use client";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { searchTrainers, type PublicTrainer } from "@/actions/trainers";
import { Avatar } from "./avatar";

/** Campo di modulo: cerca un trainer registrato e ne invia l'id come `trainerId`. */
export function TrainerPicker({ preset }: { preset: PublicTrainer | null }) {
  const [chosen, setChosen] = useState(preset);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<PublicTrainer[] | null>(null);
  useEffect(() => {
    if (q.trim().length < 2) { setFound(null); return; }
    let live = true;
    const t = setTimeout(() => { searchTrainers(q).then((r) => { if (live) setFound(r); }, () => { if (live) setFound([]); }); }, 300);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  const info = (t: PublicTrainer) => <span className="min-w-0"><span className="block font-semibold">{t.name}</span><span className="block text-sm text-muted">{[t.businessName, t.city].filter(Boolean).join(", ") || "Personal trainer"}</span></span>;
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-sm font-semibold">Il tuo personal trainer</legend>
      <input type="hidden" name="trainerId" value={chosen?.id ?? ""} />
      {chosen ? (
        <div className="flex items-center gap-3 rounded-lg border border-blue bg-blue-soft p-3"><Avatar name={chosen.name} />{info(chosen)}<button type="button" className="btn-text ml-auto" onClick={() => { setChosen(null); setQ(""); }}>Cambia</button></div>
      ) : (
        <>
          <label className="relative block"><span className="sr-only">Cerca per nome, studio, città o codice</span><Search size={18} aria-hidden className="absolute top-3.5 left-3 text-muted" />
            <input className="input pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, studio, città o codice" autoComplete="off" onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} /></label>
          <div aria-live="polite">
            {found?.length === 0 && <p className="text-sm text-muted">Nessun trainer trovato. Chiedi al tuo trainer il suo codice di 8 caratteri e scrivilo qui.</p>}
            {!!found?.length && <ul className="overflow-hidden rounded-lg border border-line rows">{found.map((t) => <li key={t.id}><button type="button" className="flex w-full items-center gap-3 p-3 text-left hover:bg-bg" onClick={() => setChosen(t)}><Avatar name={t.name} />{info(t)}</button></li>)}</ul>}
          </div>
        </>
      )}
    </fieldset>
  );
}
