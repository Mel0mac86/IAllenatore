import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);

export const programExerciseSchema = z.object({
  id: z.string().min(1).max(64),
  name: text(120).min(1, "Ogni esercizio deve avere un nome"),
  sets: z.number().int().min(1).max(20),
  reps: text(30).min(1, "Indica le ripetizioni di ogni esercizio"),
  loadKg: z.number().min(0).max(1000).nullable(),
  restSec: z.number().int().min(0).max(900),
  notes: text(500),
});
export const programDaySchema = z.object({
  id: z.string().min(1).max(64),
  name: text(80).min(1, "Ogni giorno deve avere un nome"),
  exercises: z.array(programExerciseSchema).min(1, "Ogni giorno deve avere almeno un esercizio").max(20),
});
export const programSchema = z.object({
  title: text(120).min(1, "Dai un titolo alla scheda"),
  notes: text(2000),
  days: z.array(programDaySchema).min(1, "Aggiungi almeno un giorno").max(7),
});
export type ProgramExercise = z.infer<typeof programExerciseSchema>;
export type ProgramDay = z.infer<typeof programDaySchema>;
export type ProgramContent = z.infer<typeof programSchema>;

export const logEntrySchema = z.object({
  exerciseId: z.string().max(64),
  name: text(120).min(1),
  sets: z.array(z.object({ reps: z.number().int().min(0).max(1000), kg: z.number().min(0).max(1000) })).max(30),
});
export type LogEntry = z.infer<typeof logEntrySchema>;

/** Formato richiesto al modello: niente vincoli numerici, li applica normalizeDraft. */
export const aiProgramSchema = z.object({
  title: z.string(),
  notes: z.string(),
  days: z.array(z.object({
    name: z.string(),
    exercises: z.array(z.object({
      name: z.string(), sets: z.number(), reps: z.string(), restSec: z.number(), notes: z.string(),
    })),
  })),
});

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

/** Riporta la bozza dell'IA entro i limiti dell'app. I carichi li decide il trainer. */
export function normalizeDraft(raw: z.infer<typeof aiProgramSchema>): ProgramContent {
  return programSchema.parse({
    title: raw.title.trim().slice(0, 120) || "Nuova scheda",
    notes: raw.notes.trim().slice(0, 2000),
    days: raw.days.filter((d) => d.exercises.length).slice(0, 7).map((d, i) => ({
      id: crypto.randomUUID(),
      name: d.name.trim().slice(0, 80) || `Giorno ${i + 1}`,
      exercises: d.exercises.filter((e) => e.name.trim()).slice(0, 20).map((e) => ({
        id: crypto.randomUUID(),
        name: e.name.trim().slice(0, 120),
        sets: clamp(e.sets, 1, 20),
        reps: e.reps.trim().slice(0, 30) || "10",
        loadKg: null,
        restSec: clamp(e.restSec, 0, 900),
        notes: e.notes.trim().slice(0, 500),
      })),
    })),
  });
}

export function logVolume(entries: LogEntry[]) {
  return entries.reduce((t, e) => t + e.sets.reduce((s, x) => s + x.reps * x.kg, 0), 0);
}

export const liveRowsSchema = z.record(z.string().max(64), z.array(z.object({
  reps: z.string().max(8), kg: z.string().max(8), done: z.boolean(),
})).max(30));
export type LiveRows = z.infer<typeof liveRowsSchema>;
