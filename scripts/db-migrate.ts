/**
 * Apply database migrations to the Postgres in DATABASE_URL (e.g. Neon).
 *   DATABASE_URL=postgres://... npm run db:migrate
 */
import postgres from "postgres";
import { migrate } from "../lib/db/migrate.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL to the Postgres connection string first.");
  process.exit(1);
}
const sql = postgres(url, { max: 1, onnotice: () => {} });
const db = { query: async <T,>(text: string, params: unknown[] = []) => (await sql.unsafe(text, params as never[])) as unknown as T[] };
const applied = await migrate(db, async (s) => {
  await sql.unsafe(s);
});
console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Database already up to date.");
await sql.end();
