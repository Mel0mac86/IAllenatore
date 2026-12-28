export const BAR_KG = 20;
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25] as const;

/** Dischi per lato di un bilanciere da 20 kg. `rest` è ciò che i dischi non riescono a comporre. */
export function platesFor(totalKg: number) {
  let side = (totalKg - BAR_KG) / 2;
  const plates: number[] = [];
  if (side < 0) return { plates, rest: 0, belowBar: true };
  for (const p of PLATES) while (side >= p - 1e-9) { plates.push(p); side -= p; }
  return { plates, rest: Math.round(side * 200) / 100, belowBar: false };
}
