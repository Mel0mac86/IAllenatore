const f = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
export const euro = (cents: number) => f.format(cents / 100);

/** "1.250,50", "45,5" e "45.50" in centesimi; null se non è un importo positivo valido. */
export function parseEuro(input: string): number | null {
  let s = input.replace(/[€\s]/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replaceAll(".", "");
  s = s.replace(",", ".");
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return null;
  const cents = Math.round(Number(s) * 100);
  return cents > 0 ? cents : null;
}
