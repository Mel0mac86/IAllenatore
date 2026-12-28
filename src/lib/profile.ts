import { z } from "zod";
import { addDays, isDay, today } from "./dates";
import { optionalNumber, str } from "./form";

/** I dati del profilo che possono modificare sia il cliente sia il suo trainer. */
export const profileShape = {
  phone: str(40),
  goal: str(300),
  level: z.enum(["principiante", "intermedio", "avanzato"], "Scegli il livello"),
  limitations: str(1000),
  birthDate: z.string().default("").transform((s) => s || null)
    .refine((s) => s === null || (isDay(s) && s > "1900-01-01" && s < addDays(today(), -365 * 5)), "Inserisci una data di nascita valida"),
  heightCm: optionalNumber(100, 250, "Altezza").transform((n) => (n === null ? null : Math.round(n))),
  weeklyDays: optionalNumber(1, 7, "Giorni a settimana").transform((n) => (n === null ? null : Math.round(n))),
};
