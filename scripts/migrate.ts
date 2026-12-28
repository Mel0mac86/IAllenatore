import { getDb, migratePostgres } from "@/db";

if (process.env.DATABASE_URL) await migratePostgres(process.env.DATABASE_URL);
else await getDb();
console.log("Migrazioni applicate");
process.exit(0);
