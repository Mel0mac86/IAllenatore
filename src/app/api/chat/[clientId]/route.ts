import { and, eq, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { messages } from "@/db/schema";
import { rateLimit } from "@/lib/auth";
import { readMessages, thread } from "@/lib/chat";
import { MAX_MESSAGE } from "@/lib/chat-types";
import { publish } from "@/lib/live";

type Ctx = { params: Promise<{ clientId: string }> };
const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function GET(req: Request, { params }: Ctx) {
  const t = await thread((await params).clientId);
  if (!t) return fail(404, "Conversazione non trovata.");
  const before = new Date(new URL(req.url).searchParams.get("before") ?? NaN);
  return Response.json(await readMessages(t.client.id, Number.isNaN(before.getTime()) ? undefined : before), { headers: { "Cache-Control": "no-store" } });
}

const bodySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("message"), id: z.uuid(), body: z.string().trim().min(1).max(MAX_MESSAGE) }),
  z.object({ type: z.literal("typing") }),
  z.object({ type: z.literal("read") }),
]);

export async function POST(req: Request, { params }: Ctx) {
  if (req.headers.get("sec-fetch-site") === "cross-site") return fail(403, "Richiesta non valida.");
  const t = await thread((await params).clientId);
  if (!t) return fail(404, "Conversazione non trovata.");
  const p = bodySchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, `Il messaggio deve avere da 1 a ${MAX_MESSAGE} caratteri.`);
  const clientId = t.client.id;
  const db = await getDb();

  if (p.data.type === "read") {
    const seen = await db.update(messages).set({ readAt: new Date() })
      .where(and(eq(messages.clientId, clientId), ne(messages.sender, t.me), isNull(messages.readAt))).returning({ id: messages.id });
    // Anche a chi legge: aggiorna il contatore negli altri suoi dispositivi.
    if (seen.length) await publish([t.other, t.user.id], { type: "read", clientId });
    return Response.json({ ok: true });
  }
  if (!t.canWrite) return fail(403, "Non puoi scrivere in questa conversazione.");
  if (p.data.type === "typing") {
    await publish([t.other], { type: "typing", clientId });
    return Response.json({ ok: true });
  }
  if (!(await rateLimit(`chat:${t.user.id}`, 40, 1))) return fail(429, "Stai scrivendo troppo in fretta. Riprova tra un minuto.");
  await db.insert(messages).values({ id: p.data.id, clientId, sender: t.me, body: p.data.body, createdAt: new Date() }).onConflictDoNothing();
  await publish([t.other, t.user.id], { type: "message", clientId });
  return Response.json({ ok: true });
}
