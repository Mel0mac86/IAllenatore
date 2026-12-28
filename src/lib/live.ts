import "server-only";
import { EventEmitter } from "node:events";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { getDb } from "@/db";

/** Gli eventi dicono solo che cosa è cambiato: i dati si rileggono dal server, con i suoi controlli di accesso. */
export type LiveEvent = { type: "data" | "message" | "read" | "typing"; clientId?: string };

const CHANNEL = "iallenatore";
const store = globalThis as unknown as { __bus?: EventEmitter; __listening?: Promise<unknown> };
const bus = () => (store.__bus ??= new EventEmitter().setMaxListeners(0));
const deliver = (to: (string | null)[], event: LiveEvent) => { for (const id of to) if (id) bus().emit(id, event); };

/** Con Postgres gli eventi passano dal database, così arrivano anche agli altri processi del server. */
function listen() {
  const url = process.env.DATABASE_DIRECT_URL || process.env.DATABASE_URL;
  if (!url) return Promise.resolve();
  return (store.__listening ??= postgres(url, { max: 1, onnotice: () => {} })
    .listen(CHANNEL, (raw) => { const { to, event } = JSON.parse(raw); deliver(to, event); })
    .catch((e) => { store.__listening = undefined; throw e; }));
}

/** Non fa mai fallire l'operazione che l'ha chiamata: le pagine si riallineano comunque ogni minuto. */
export async function publish(to: (string | null)[], event: LiveEvent) {
  try {
    if (!process.env.DATABASE_URL) return deliver(to, event);
    await (await getDb()).execute(sql`select pg_notify(${CHANNEL}, ${JSON.stringify({ to, event })})`);
  } catch (e) {
    console.error("Evento in tempo reale non inviato", e);
  }
}

export async function subscribe(userId: string, fn: (e: LiveEvent) => void) {
  await listen();
  bus().on(userId, fn);
  return () => { bus().off(userId, fn); };
}
