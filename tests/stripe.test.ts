import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

vi.mock("server-only", () => ({}));
const retrieve = vi.hoisted(() => vi.fn());
vi.mock("stripe", () => ({ default: class { subscriptions = { retrieve }; } }));

import { getDb } from "@/db";
import { trainers, users } from "@/db/schema";
import { syncSubscription } from "@/lib/stripe";

const sub = (id: string, status: string, price: string) => ({
  id, status, customer: "cus_1", cancel_at_period_end: false, cancel_at: null,
  items: { data: [{ price: { id: price }, current_period_end: 1_800_000_000 }] },
});
let id = "";
const state = async () => (await (await getDb()).select().from(trainers).where(eq(trainers.userId, id)))[0];

beforeAll(async () => {
  Object.assign(process.env, { PGLITE_DIR: "memory://", STRIPE_SECRET_KEY: "x", STRIPE_PRICE_STARTER: "p_s", STRIPE_PRICE_PRO: "p_p" });
  delete process.env.DATABASE_URL;
  const db = await getDb();
  [{ id }] = await db.insert(users).values({ role: "trainer", email: "t@example.com", name: "T", passwordHash: "x" }).returning({ id: users.id });
}, 30_000);
beforeEach(async () => {
  const db = await getDb();
  await db.delete(trainers);
  await db.insert(trainers).values({ userId: id, code: "TEST2345", trialEndsAt: new Date(), stripeCustomerId: "cus_1" });
});

it("attiva, cambia e chiude il piano", async () => {
  retrieve.mockResolvedValueOnce(sub("s1", "active", "p_s"));
  await syncSubscription("s1");
  expect(await state()).toMatchObject({ plan: "starter", subscriptionStatus: "active", stripeSubscriptionId: "s1" });
  retrieve.mockResolvedValueOnce(sub("s1", "active", "p_p"));
  await syncSubscription("s1");
  expect((await state()).plan).toBe("pro");
  retrieve.mockResolvedValueOnce(sub("s1", "canceled", "p_p"));
  await syncSubscription("s1");
  expect((await state()).subscriptionStatus).toBe("canceled");
});
it("la chiusura del vecchio abbonamento non spegne il nuovo", async () => {
  retrieve.mockResolvedValueOnce(sub("s2", "active", "p_p"));
  await syncSubscription("s2");
  retrieve.mockResolvedValueOnce(sub("s1", "canceled", "p_s"));
  await syncSubscription("s1");
  expect(await state()).toMatchObject({ plan: "pro", subscriptionStatus: "active", stripeSubscriptionId: "s2" });
});
