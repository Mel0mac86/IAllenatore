import { z } from "zod";

export type FormState = { error?: string; ok?: string; link?: string } | null;

/** Primo messaggio utile di un errore di validazione. */
export const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "Controlla i dati inseriti";
export const read = <T extends z.ZodType>(schema: T, form: FormData) => schema.safeParse(Object.fromEntries(form));

export const str = (max: number) => z.string().trim().max(max, `Testo troppo lungo (massimo ${max} caratteri)`).default("");
export const required = (msg: string, max = 120) => z.string(msg).trim().min(1, msg).max(max, `Testo troppo lungo (massimo ${max} caratteri)`);
export const emailField = z.string("Inserisci l'email").trim().toLowerCase().pipe(z.email("Inserisci un'email valida").max(200));
export const newPassword = z.string("Inserisci una password").min(10, "La password deve avere almeno 10 caratteri").max(200);
/** Numero facoltativo che accetta la virgola. */
export const optionalNumber = (min: number, max: number, label: string) =>
  z.string().default("").transform((s) => (s.trim() === "" ? null : Number(s.replace(",", "."))))
    .refine((n) => n === null || (n >= min && n <= max), `${label}: inserisci un valore tra ${min} e ${max}`);
