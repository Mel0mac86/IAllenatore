import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { Chat } from "@/components/chat";
import { LinkStatus } from "@/components/link-status";
import { getDb } from "@/db";
import { trainers, users } from "@/db/schema";
import { requireClient } from "@/lib/auth";
import { readMessages } from "@/lib/chat";

export const metadata: Metadata = { title: "Messaggi" };
export default async function Page() {
  const { client } = await requireClient();
  if (!client) return <LinkStatus />;
  const [[trainer], { messages, more }] = await Promise.all([
    (await getDb()).select({ name: users.name, business: trainers.businessName }).from(users).innerJoin(trainers, eq(trainers.userId, users.id)).where(eq(users.id, client.trainerId)),
    readMessages(client.id),
  ]);
  return <div className="card flex h-[calc(100dvh-12.5rem)] min-h-80 overflow-hidden p-0 sm:p-0 lg:h-[calc(100dvh-4rem)]"><Chat clientId={client.id} me="client" name={trainer.name} sub={trainer.business || "Il tuo trainer"} initial={messages} more={more} canWrite /></div>;
}
