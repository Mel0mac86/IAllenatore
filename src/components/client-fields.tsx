import type { clients } from "@/db/schema";
import { Field } from "./ui";

export function ClientFields({ c }: { c?: typeof clients.$inferSelect }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Nome e cognome"><input className="input" name="name" defaultValue={c?.name} required maxLength={120} /></Field>
      <Field label="Livello"><select className="input" name="level" defaultValue={c?.level}><option value="principiante">Principiante</option><option value="intermedio">Intermedio</option><option value="avanzato">Avanzato</option></select></Field>
      {c?.userId ? <input type="hidden" name="email" value={c.email} /> : <Field label="Email" hint="Serve per l'accesso al portale"><input className="input" name="email" type="email" defaultValue={c?.email} maxLength={200} /></Field>}
      <Field label="Telefono"><input className="input" name="phone" type="tel" defaultValue={c?.phone} maxLength={40} /></Field>
      <Field label="Obiettivo" className="sm:col-span-2"><input className="input" name="goal" defaultValue={c?.goal} maxLength={300} /></Field>
      <Field label="Infortuni e limitazioni" className="sm:col-span-2" hint="L'IA ne tiene conto nelle bozze: non scrivere qui nomi o contatti."><textarea className="input" name="limitations" rows={2} defaultValue={c?.limitations} maxLength={1000} /></Field>
      <Field label="Note private" className="sm:col-span-2" hint="Le vedi solo tu e non vengono inviate all'IA."><textarea className="input" name="notes" rows={3} defaultValue={c?.notes} maxLength={3000} /></Field>
    </div>
  );
}
