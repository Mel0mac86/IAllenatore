import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { addDays, fromRomeLocal, isDay, mondayOf, toRomeLocal } from "@/lib/dates";
import { parseEuro } from "@/lib/money";
import { accessOf } from "@/lib/plans";
import { platesFor } from "@/lib/plates";
import { normalizeDraft } from "@/lib/program";

describe("date di Roma", () => {
  it("rispetta ora solare e legale", () => {
    expect(fromRomeLocal("2026-01-15T18:00").toISOString()).toBe("2026-01-15T17:00:00.000Z");
    expect(fromRomeLocal("2026-07-15T18:00").toISOString()).toBe("2026-07-15T16:00:00.000Z");
  });
  it("è reversibile nei giorni del cambio d'ora", () => {
    for (const s of ["2026-03-29T00:30", "2026-03-29T03:30", "2026-10-25T00:30", "2026-10-25T03:30"])
      expect(toRomeLocal(fromRomeLocal(s))).toBe(s);
  });
  it("calcola settimane e giorni", () => {
    expect(mondayOf("2026-12-27")).toBe("2026-12-21");
    expect(mondayOf("2026-12-28")).toBe("2026-12-28");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(isDay("2026-02-30")).toBe(false);
    expect(isDay("2026-99-99")).toBe(false);
  });
});

it("legge gli importi all'italiana", () => {
  expect(["45", "45,5", "45.50", "1.250,50", "€ 60", "1.250"].map(parseEuro)).toEqual([4500, 4550, 4550, 125050, 6000, 125000]);
  expect(["", "0", "-5", "abc", "1,234"].map(parseEuro)).toEqual([null, null, null, null, null]);
});

it("compone i dischi del bilanciere", () => {
  expect(platesFor(100)).toEqual({ plates: [25, 15], rest: 0, belowBar: false });
  expect(platesFor(62.5).plates).toEqual([20, 1.25]);
  expect(platesFor(61)).toEqual({ plates: [20], rest: 1, belowBar: false });
  expect(platesFor(15).belowBar).toBe(true);
});

describe("accesso", () => {
  const now = new Date("2026-06-15T12:00:00Z");
  const old = new Date("2026-01-01T00:00:00Z");
  it("blocca le scritture a prova scaduta", () => {
    expect(accessOf({ plan: null, subscriptionStatus: null, trialEndsAt: old }, now).canWrite).toBe(false);
    expect(accessOf({ plan: null, subscriptionStatus: null, trialEndsAt: new Date("2026-06-20T12:00:00Z") }, now)).toMatchObject({ canWrite: true, daysLeft: 5 });
  });
  it("segue lo stato dell'abbonamento", () => {
    expect(accessOf({ plan: "pro", subscriptionStatus: "active", trialEndsAt: old }, now)).toMatchObject({ canWrite: true, name: "Pro" });
    expect(accessOf({ plan: "pro", subscriptionStatus: "canceled", trialEndsAt: old }, now).canWrite).toBe(false);
  });
});

it("verifica le password", async () => {
  const h = await hashPassword("segreta-123");
  expect(await verifyPassword("segreta-123", h)).toBe(true);
  expect(await verifyPassword("sbagliata", h)).toBe(false);
});

it("riporta la bozza IA entro i limiti", () => {
  const ex = { name: "Plank", sets: 99, reps: "", restSec: -4, notes: "x".repeat(900) };
  const p = normalizeDraft({ title: "", notes: "", days: [{ name: "", exercises: [ex] }, { name: "vuoto", exercises: [] }] });
  expect(p.days).toHaveLength(1);
  expect(p.days[0].exercises[0]).toMatchObject({ sets: 20, reps: "10", restSec: 0, loadKg: null });
});
