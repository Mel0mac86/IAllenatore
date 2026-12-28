import type Stripe from "stripe";
import { stripe, stripeConfigured, syncSubscription } from "@/lib/stripe";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripeConfigured() || !secret) return new Response("Stripe non configurato", { status: 503 });
  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await req.text(), req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Firma non valida", { status: 400 });
  }
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      // Un errore qui diventa un 500: Stripe riproverà.
      await syncSubscription(event.data.object.id);
  }
  return Response.json({ received: true });
}
