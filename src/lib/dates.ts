export const TZ = "Europe/Rome";

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

/** Data e ora di Roma come "YYYY-MM-DDTHH:mm". */
export function toRomeLocal(d: Date): string {
  const p = Object.fromEntries(parts.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
export const romeDay = (d: Date) => toRomeLocal(d).slice(0, 10);
export const today = () => romeDay(new Date());

/** Interpreta "YYYY-MM-DDTHH:mm" come ora di Roma, ora legale compresa. */
export function fromRomeLocal(local: string): Date {
  const wanted = Date.parse(`${local}:00Z`);
  let guess = wanted;
  for (let i = 0; i < 2; i++) guess += wanted - Date.parse(`${toRomeLocal(new Date(guess))}:00Z`);
  return new Date(guess);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function mondayOf(day: string): string {
  return addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
}
export function isDay(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
}

const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("it-IT", { timeZone: TZ, ...o });
const dayF = f({ day: "numeric", month: "short", year: "numeric" });
const timeF = f({ hour: "2-digit", minute: "2-digit" });
const weekdayF = f({ weekday: "long", day: "numeric", month: "long" });
const asDate = (d: Date | string) => (typeof d === "string" ? new Date(`${d}T12:00:00Z`) : d);
export const fmtDay = (d: Date | string) => dayF.format(asDate(d));
export const fmtWeekday = (d: Date | string) => weekdayF.format(asDate(d));
export const fmtTime = (d: Date) => timeF.format(d);
