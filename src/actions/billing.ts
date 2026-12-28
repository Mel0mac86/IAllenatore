"use server";
import { and, eq, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { trainers } from "@/db/schema";
import { requireTrainer } from "@/lib/auth";
import { appUrl } from "@/lib/email";
import type { FormState } from "@/lib/form";
import { hasSubscription, PLANS, type PlanId } from "@/lib/plans";
import { priceOf, stripe, stripeConfigured } from "@/lib/stripe";

const NOT_READY = "I pagamenti non sono ancora configurati su questo server.";
const back = () => `${appUrl()}/app/abbonamento`;

export async function startCheckout(plan: PlanId, _: FormState): Promise<FormState> {
  const t = await requireTrainer();
  if (!stripeConfigured()) return { error: NOT_READY };
  if (!Object.hasOwn(PLANS, plan)) return { error: "Piano non valido." };
  // Chi ha già un abbonamento lo cambia dal portale: un secondo checkout lo farebbe pagare due volte.
  if (hasSubscription(t.trainer)) return openPortal(null);
  let url: string | null;
  try {
    let customer = t.trainer.stripeCustomerId;
    if (!customer) {
      const created = await stripe().customers.create({ email: t.email, name: t.name }, { idempotencyKey: `customer-${t.id}` });
      customer = created.id;
      await (await getDb()).update(trainers).set({ stripeCustomerId: customer })
        .where(and(eq(trainers.userId, t.id), isNull(trainers.stripeCustomerId)));
    }
    const session = await stripe().checkout.sessions.create({
      mode: "subscription", customer, locale: "it",
      line_items: [{ price: priceOf(plan), quantity: 1 }],
      success_url: `${back()}?esito=ok`, cancel_url: back(),
    });
    url = session.url;
  } catch (e) {
    console.error("Checkout Stripe fallito", e);
    return { error: "Stripe non risponde. Riprova tra poco." };
  }
  redirect(url!);
}

export async function openPortal(_: FormState): Promise<FormState> {
  const t = await requireTrainer();
  if (!stripeConfigured()) return { error: NOT_READY };
  if (!t.trainer.stripeCustomerId) return { error: "Non hai ancora un abbonamento." };
  let url: string;
  try {
    url = (await stripe().billingPortal.sessions.create({ customer: t.trainer.stripeCustomerId, return_url: back() })).url;
  } catch (e) {
    console.error("Portale Stripe fallito", e);
    return { error: "Stripe non risponde. Riprova tra poco." };
  }
  redirect(url);
}
