import "server-only";
import { eq } from "drizzle-orm";
import Stripe from "stripe";
import { getDb } from "@/db";
import { trainers } from "@/db/schema";
import type { PlanId } from "./plans";

let client: Stripe | undefined;
export const stripeConfigured = () =>
  !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_STARTER && process.env.STRIPE_PRICE_PRO);
export const stripe = () => (client ??= new Stripe(process.env.STRIPE_SECRET_KEY!));
export const priceOf = (plan: PlanId) =>
  plan === "starter" ? process.env.STRIPE_PRICE_STARTER! : process.env.STRIPE_PRICE_PRO!;

/** Rilegge sempre lo stato da Stripe: eventi doppi o fuori ordine non fanno danni. */
export async function syncSubscription(subscriptionId: string) {
  const sub = await stripe().subscriptions.retrieve(subscriptionId);
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const db = await getDb();
  const [t] = await db.select().from(trainers).where(eq(trainers.stripeCustomerId, customerId));
  if (!t) return;
  const ended = sub.status === "canceled" || sub.status === "incomplete_expired";
  // La chiusura di un vecchio abbonamento non deve spegnere quello nuovo.
  if (ended && t.stripeSubscriptionId && t.stripeSubscriptionId !== sub.id) return;
  const item = sub.items.data[0];
  const plan: PlanId | null = item?.price.id === process.env.STRIPE_PRICE_PRO ? "pro"
    : item?.price.id === process.env.STRIPE_PRICE_STARTER ? "starter" : null;
  if (!plan) console.error("Prezzo Stripe non riconosciuto", item?.price.id);
  await db.update(trainers).set({
    plan, subscriptionStatus: sub.status, stripeSubscriptionId: sub.id,
    cancelAtPeriodEnd: sub.cancel_at_period_end || sub.cancel_at != null,
    currentPeriodEnd: item ? new Date(item.current_period_end * 1000) : null,
  }).where(eq(trainers.userId, t.userId));
}
