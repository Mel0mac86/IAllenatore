export const TRIAL_DAYS = 14;

export const PLANS = {
  starter: { name: "Starter", priceEuro: 19, maxClients: 15, aiPerMonth: 15 },
  pro: { name: "Pro", priceEuro: 39, maxClients: Infinity, aiPerMonth: 100 },
} as const;
export type PlanId = keyof typeof PLANS;
const TRIAL = { name: "Prova gratuita", maxClients: 15, aiPerMonth: 5 };

type Billing = { plan: PlanId | null; subscriptionStatus: string | null; trialEndsAt: Date };

/** past_due resta attivo: Stripe sta ancora ritentando l'addebito. */
const ACTIVE = new Set(["active", "trialing", "past_due"]);
export const hasSubscription = (t: Billing) => !!t.plan && ACTIVE.has(t.subscriptionStatus ?? "");

/** `canWrite` falso = account in sola lettura: i dati restano consultabili. */
export function accessOf(t: Billing, now = new Date()) {
  if (hasSubscription(t)) return { ...PLANS[t.plan!], kind: "paid" as const, canWrite: true, daysLeft: 0 };
  const ms = t.trialEndsAt.getTime() - now.getTime();
  return { ...TRIAL, kind: "trial" as const, canWrite: ms > 0, daysLeft: Math.max(0, Math.ceil(ms / 86_400_000)) };
}
