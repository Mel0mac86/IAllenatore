"use client";
import { useState, useTransition } from "react";
import { generateDraft, saveProgram } from "@/actions/programs";
import type { ProgramContent, ProgramDay, ProgramExercise } from "@/lib/program";
import { Barbell, platesText } from "./barbell";

type Client = { id: string; name: string; goal: string; level: string };
const newExercise = (): ProgramExercise => ({ id: crypto.randomUUID(), name: "", sets: 3, reps: "10", loadKg: null, restSec: 90, notes: "" });
const newDay = (n: number): ProgramDay => ({ id: crypto.randomUUID(), name: `Giorno ${n}`, exercises: [newExercise()] });
const swap = <T,>(a: T[], i: number, j: number) => { const b = [...a]; [b[i], b[j]] = [b[j], b[i]]; return b; };

export function ProgramBuilder({ id, clientId: initialClient, content, clients, catalog, ai }: {
  id: string | null; clientId: string | null; content: ProgramContent | null; clients: Client[];
  catalog: { name: string; equipment: string }[]; ai: { ready: boolean; left: number };
}) {
  const [program, setProgram] = useState<ProgramContent>(() => content ?? { title: "", notes: "", days: [{ ...newDay(1), id: "g1", exercises: [{ ...newExercise(), id: "e1" }] }] });
  const [clientId, setClientId] = useState(initialClient);
  const [error, setError] = useState("");
  const [drafted, setDrafted] = useState(false);
  const [left, setLeft] = useState(ai.left);
  const [saving, startSaving] = useTransition();
  const barbell = new Set(catalog.filter((c) => c.equipment === "Bilanciere").map((c) => c.name));

  const setDays = (f: (d: ProgramDay[]) => ProgramDay[]) => setProgram((p) => ({ ...p, days: f(p.days) }));
  const patchDay = (d: number, f: (x: ProgramDay) => ProgramDay) => setDays((ds) => ds.map((x, i) => (i === d ? f(x) : x)));
  const patchEx = (d: number, e: number, patch: Partial<ProgramExercise>) =>
    patchDay(d, (day) => ({ ...day, exercises: day.exercises.map((x, i) => (i === e ? { ...x, ...patch } : x)) }));

  return (
    <div className="grid gap-6">
      <div className="card grid gap-4 sm:grid-cols-2">
        <label className="field">Titolo della scheda
          <input className="input" value={program.title} maxLength={120} placeholder="Forza, blocco 1" onChange={(e) => setProgram({ ...program, title: e.target.value })} />
        </label>
        <label className="field">Cliente
          <select className="input" value={clientId ?? ""} onChange={(e) => setClientId(e.target.value || null)}>
            <option value="">Nessuno, salva come modello</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="field sm:col-span-2">Note per il cliente
          <textarea className="input" rows={3} maxLength={2000} value={program.notes} onChange={(e) => setProgram({ ...program, notes: e.target.value })} />
        </label>
      </div>

      <AiPanel key={clientId ?? "modello"} client={clients.find((c) => c.id === clientId)} ready={ai.ready} left={left}
        hasWork={program.days.some((d) => d.exercises.some((e) => e.name.trim()))}
        onDraft={(c, n) => { setProgram(c); setLeft(n); setDrafted(true); }} />
      {drafted && <p role="status" className="rounded-md border-l-4 border-yellow bg-white p-4"><strong>Questa è una bozza dell&apos;IA.</strong> Controlla esercizi, volumi e limitazioni del cliente, poi aggiungi i carichi. Il cliente la vede solo dopo il salvataggio.</p>}

      <datalist id="catalogo">{catalog.map((c) => <option key={c.name} value={c.name} />)}</datalist>

      {program.days.map((day, d) => (
        <section key={day.id} className="card grid gap-4" aria-label={day.name}>
          <div className="flex flex-wrap items-end gap-3">
            <label className="field grow">Nome del giorno
              <input className="input font-bold" value={day.name} maxLength={80} onChange={(e) => patchDay(d, (x) => ({ ...x, name: e.target.value }))} />
            </label>
            {program.days.length > 1 && <button type="button" className="btn-text min-h-11 text-red" onClick={() => setDays((ds) => ds.filter((_, i) => i !== d))}>Elimina giorno</button>}
          </div>
          <ol className="rows">
            {day.exercises.map((ex, e) => (
              <li key={ex.id} className="grid gap-3 py-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_5rem_7rem_6rem_7rem]">
                  <label className="field col-span-2 sm:col-span-1">Esercizio
                    <input className="input" list="catalogo" value={ex.name} maxLength={120} onChange={(v) => patchEx(d, e, { name: v.target.value })} />
                  </label>
                  <label className="field">Serie
                    <input className="input" type="number" min={1} max={20} value={ex.sets || ""} onChange={(v) => patchEx(d, e, { sets: v.target.valueAsNumber || 0 })} />
                  </label>
                  <label className="field">Ripetizioni
                    <input className="input" value={ex.reps} maxLength={30} onChange={(v) => patchEx(d, e, { reps: v.target.value })} />
                  </label>
                  <label className="field">Kg
                    <input className="input" type="number" min={0} max={1000} step="any" value={ex.loadKg ?? ""} onChange={(v) => patchEx(d, e, { loadKg: Number.isNaN(v.target.valueAsNumber) ? null : v.target.valueAsNumber })} />
                  </label>
                  <label className="field">Recupero, sec
                    <input className="input" type="number" min={0} max={900} step={5} value={Number.isNaN(ex.restSec) ? "" : ex.restSec} onChange={(v) => patchEx(d, e, { restSec: v.target.valueAsNumber })} />
                  </label>
                </div>
                {ex.loadKg !== null && barbell.has(ex.name) && (
                  <div className="flex items-center gap-3 text-sm text-muted"><Barbell kg={ex.loadKg} className="h-10 w-28" />{platesText(ex.loadKg)}</div>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <input className="input basis-full sm:w-auto sm:grow sm:basis-60" aria-label={`Note per ${ex.name || "l'esercizio"}`} placeholder="Note tecniche" value={ex.notes} maxLength={500} onChange={(v) => patchEx(d, e, { notes: v.target.value })} />
                  <button type="button" className="btn-text" disabled={e === 0} aria-label={`Sposta su ${ex.name}`} onClick={() => patchDay(d, (x) => ({ ...x, exercises: swap(x.exercises, e, e - 1) }))}>Su</button>
                  <button type="button" className="btn-text" disabled={e === day.exercises.length - 1} aria-label={`Sposta giù ${ex.name}`} onClick={() => patchDay(d, (x) => ({ ...x, exercises: swap(x.exercises, e, e + 1) }))}>Giù</button>
                  <button type="button" className="btn-text text-red" disabled={day.exercises.length === 1} aria-label={`Togli ${ex.name}`} onClick={() => patchDay(d, (x) => ({ ...x, exercises: x.exercises.filter((_, i) => i !== e) }))}>Togli</button>
                </div>
              </li>
            ))}
          </ol>
          {day.exercises.length < 20 && <button type="button" className="btn-soft justify-self-start" onClick={() => patchDay(d, (x) => ({ ...x, exercises: [...x.exercises, newExercise()] }))}>Aggiungi esercizio</button>}
        </section>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        {program.days.length < 7 && <button type="button" className="btn-soft" onClick={() => setDays((ds) => [...ds, newDay(ds.length + 1)])}>Aggiungi giorno</button>}
        <button type="button" className="btn" disabled={saving} onClick={() => startSaving(async () => {
          setError("");
          const bad = program.days.some((x) => x.exercises.some((e) => !e.sets || Number.isNaN(e.restSec)));
          if (bad) return setError("Completa serie e recupero di ogni esercizio.");
          const r = await saveProgram({ id, clientId, content: program });
          if (r?.error) setError(r.error);
        })}>{saving ? "Salvataggio…" : "Salva scheda"}</button>
        <p aria-live="polite" className="font-medium text-red">{error}</p>
      </div>
    </div>
  );
}

function AiPanel({ client, ready, left, hasWork, onDraft }: {
  client?: Client; ready: boolean; left: number; hasWork: boolean; onDraft: (c: ProgramContent, left: number) => void;
}) {
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  if (!ready) return <p className="card text-muted">Il generatore di bozze con IA si attiva quando il server ha una chiave API. Intanto puoi comporre la scheda a mano.</p>;
  return (
    <details className="card" open={!hasWork}>
      <summary className="cursor-pointer text-lg font-bold">Prepara una bozza con l&apos;IA</summary>
      <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        if (hasWork && !window.confirm("La bozza sostituirà gli esercizi già inseriti. Continuare?")) return;
        start(async () => {
          setError("");
          try {
            const r = await generateDraft({
              clientId: client?.id ?? null, goal: f.get("goal"), level: f.get("level"), daysPerWeek: Number(f.get("days")),
              minutes: Number(f.get("minutes")), equipment: f.get("equipment"), request: f.get("request"),
            });
            if ("error" in r) setError(r.error); else onDraft(r.content, r.left);
          } catch { setError("Connessione interrotta. Riprova."); }
        });
      }}>
        <label className="field">Obiettivo<input name="goal" className="input" defaultValue={client?.goal} maxLength={300} required placeholder="Aumentare la massa muscolare" /></label>
        <label className="field">Livello
          <select name="level" className="input" defaultValue={client?.level ?? "principiante"}><option value="principiante">Principiante</option><option value="intermedio">Intermedio</option><option value="avanzato">Avanzato</option></select>
        </label>
        <label className="field">Giorni a settimana<input name="days" type="number" min={1} max={7} defaultValue={3} required className="input" /></label>
        <label className="field">Minuti per seduta<input name="minutes" type="number" min={15} max={180} step={5} defaultValue={60} required className="input" /></label>
        <label className="field sm:col-span-2">Attrezzatura<input name="equipment" className="input" defaultValue="Palestra completa" maxLength={300} required /></label>
        <label className="field sm:col-span-2">Altre richieste<textarea name="request" rows={2} maxLength={1000} className="input" placeholder="Più lavoro sui glutei, niente salti" /></label>
        <p className="text-sm text-muted sm:col-span-2">
          {client ? "L'IA riceve anche le limitazioni fisiche annotate nella scheda cliente. " : ""}Nome e contatti non vengono mai inviati: non scriverli nelle richieste. Bozze rimaste negli ultimi 30 giorni: {left}.
        </p>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button className="btn" disabled={busy || left <= 0}>{busy ? "Sto preparando la bozza, può volerci un minuto…" : "Genera bozza"}</button>
          <p aria-live="polite" className="font-medium text-red">{error}</p>
        </div>
      </form>
    </details>
  );
}
