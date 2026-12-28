import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import { migrate as migratePg } from "drizzle-orm/postgres-js/migrator";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PgliteDatabase<typeof schema>;
const store = globalThis as unknown as { __db?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    // I due driver espongono la stessa API di query: usiamo un solo tipo.
    return drizzlePg(postgres(url, { max: 10 }), { schema }) as unknown as Db;
  }
  if (process.env.NODE_ENV === "production" && !process.env.PGLITE_DIR) {
    throw new Error("DATABASE_URL non configurata");
  }
  const { mkdirSync } = await import("node:fs");
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR || ".data/pg";
  if (!dir.startsWith("memory://")) mkdirSync(dir, { recursive: true });
  const db = drizzle(new PGlite(dir), { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  return db;
}

export function getDb(): Promise<Db> {
  return (store.__db ??= connect().catch((e) => {
    store.__db = undefined;
    throw e;
  }));
}

/** Postgres si migra con un comando esplicito prima del deploy, non all'avvio. */
export async function migratePostgres(url: string) {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    await migratePg(drizzlePg(sql), { migrationsFolder: "drizzle" });
  } finally {
    await sql.end();
  }
}
