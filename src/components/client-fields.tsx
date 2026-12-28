import type { clients } from "@/db/schema";
import { Field } from "./ui";

type Client = typeof clients.$inferSelect;
export type Profile = Pick<Client, "name" | "phone" | "goal" | "level" | "limitations" | "birthDate" | "heightCm" | "weeklyDays">;

/** I campi che cliente e trainer compilano entrambi. */
export function ProfileFields({ c, own }: { c?: Profile; own?: boolean }) {
  return (
    <>
      <Field label="Telefono"><input className="input" name="phone" type="tel" defaultValue={c?.phone} maxLength={40} /></Field>
      <Field label="Data di nascita"><input className="input" name="birthDate" type="date" defaultValue={c?.birthDate ?? ""} /></Field>
      <Field label="Altezza, cm"><input className="input" name="heightCm" inputMode="numeric" defaultValue={c?.heightCm ?? ""} /></Field>
      <Field label="Giorni di allenamento a settimana"><input className="input" name="weeklyDays" type="number" min={1} max={7} defaultValue={c?.weeklyDays ?? ""} /></Field>
      <Field label="Livello"><select className="input" name="level" defaultValue={c?.level}><option value="principiante">Principiante</option><option value="intermedio">Intermedio</option><option value="avanzato">Avanzato</option></select></Field>
      <Field label="Obiettivo"><input className="input" name="goal" defaultValue={c?.goal} maxLength={300} placeholder={own ? "Perdere 5 kg, correre una 10 km…" : undefined} /></Field>
      <Field label="Infortuni e limitazioni" className="sm:col-span-2" hint={own ? "Aiuta il trainer, e l'IA che prepara le bozze, a evitare esercizi dannosi. Non scrivere qui nomi o contatti." : "L'IA ne tiene conto nelle bozze: non scrivere qui nomi o contatti."}><textarea className="input" name="limitations" rows={2} defaultValue={c?.limitations} maxLength={1000} /></Field>
    </>
  );
}

/** Solo per il trainer: comprende le note private. */
export function ClientFields({ c }: { c?: Client }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Nome e cognome"><input className="input" name="name" defaultValue={c?.name} required maxLength={120} /></Field>
      {c?.userId ? <Field label="Email" hint="È quella con cui accede il cliente"><input className="input bg-bg" name="email" value={c.email} readOnly /></Field> : <Field label="Email" hint="Serve per l'accesso al portale"><input className="input" name="email" type="email" defaultValue={c?.email} maxLength={200} /></Field>}
      <ProfileFields c={c} />
      <Field label="Note private" className="sm:col-span-2" hint="Le vedi solo tu e non vengono inviate all'IA."><textarea className="input" name="notes" rows={3} defaultValue={c?.notes} maxLength={3000} /></Field>
    </div>
  );
}
