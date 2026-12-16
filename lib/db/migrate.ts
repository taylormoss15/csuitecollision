/**
 * Applies db/migrations/*.sql in name order, once each, recording them in
 * schema_migrations. Used by local PGlite on start-up and by `npm run db:migrate`
 * for Neon (or any Postgres). Node only.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

interface Q {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
}

export async function migrate(db: Q, exec: (sql: string) => Promise<void>, dir = join(/* turbopackIgnore: true */ process.cwd(), "db/migrations")) {
  const files = readdirSync(/* turbopackIgnore: true */ dir).filter((f) => f.endsWith(".sql")).sort();
  const table = await db.query<{ t: string | null }>("select to_regclass('public.schema_migrations')::text as t");
  const done = new Set<string>();
  if (table[0]?.t) {
    for (const r of await db.query<{ name: string }>("select name from schema_migrations")) done.add(r.name);
  }
  const applied: string[] = [];
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = readFileSync(/* turbopackIgnore: true */ join(dir, f), "utf8");
    await exec(`begin;\n${sql}\n;commit;`);
    applied.push(f);
    // schema_migrations is created by 0002, so record everything applied so far once it exists.
    const exists = await db.query<{ t: string | null }>("select to_regclass('public.schema_migrations')::text as t");
    if (exists[0]?.t) {
      for (const a of [...done, ...applied]) {
        await db.query("insert into schema_migrations (name) values ($1) on conflict do nothing", [a]);
      }
    }
  }
  return applied;
}
