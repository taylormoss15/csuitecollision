/**
 * Browser stand-in for lib/db: the same Postgres (PGlite, WebAssembly) running
 * in the tab, saved in IndexedDB. Same SQL and migrations as the real app.
 */
import { PGlite } from "@electric-sql/pglite";
import m1 from "../../db/migrations/0001_schema.sql";
import m2 from "../../db/migrations/0002_onboarding.sql";
import m3 from "../../db/migrations/0003_location_event.sql";
import m4 from "../../db/migrations/0004_dashboard.sql";

export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}

const MIGRATIONS: [string, string][] = [
  ["0001_schema.sql", m1],
  ["0002_onboarding.sql", m2],
  ["0003_location_event.sql", m3],
  ["0004_dashboard.sql", m4],
];

export interface Assets {
  wasm: WebAssembly.Module;
  initdb: WebAssembly.Module;
  data: Blob;
}
let assets: Assets | null = null;
export function provideAssets(a: Assets) {
  assets = a;
}

let dbp: Promise<Db> | null = null;
export const DATA_DIR = "idb://csuite-preview";

export function getDb(): Promise<Db> {
  if (!dbp) dbp = open();
  return dbp;
}
export const driverName = () => "pglite" as const;
export const json = (v: unknown) => JSON.stringify(v ?? null);

async function open(): Promise<Db> {
  if (!assets) throw new Error("Database files not loaded");
  const opts = { pgliteWasmModule: assets.wasm, initdbWasmModule: assets.initdb, fsBundle: assets.data };
  let pg: PGlite;
  try {
    pg = new PGlite(DATA_DIR, opts as never);
    await pg.waitReady;
  } catch {
    pg = new PGlite(opts as never); // IndexedDB unavailable: keep it in memory for this visit
    await pg.waitReady;
  }
  const direct: Db = {
    query: async <T,>(text: string, params: unknown[] = []) => (await pg.query<T>(text, params)).rows,
    tx: (fn) => fn(direct),
  };
  const done = new Set<string>();
  const [{ t }] = await direct.query<{ t: string | null }>("select to_regclass('public.schema_migrations')::text as t");
  if (t) for (const r of await direct.query<{ name: string }>("select name from schema_migrations")) done.add(r.name);
  for (const [name, sql] of MIGRATIONS) {
    if (done.has(name)) continue;
    await pg.exec(`begin;\n${sql}\n;commit;`);
    done.add(name);
    const [{ t: has }] = await direct.query<{ t: string | null }>("select to_regclass('public.schema_migrations')::text as t");
    if (has) for (const n of done) await direct.query("insert into schema_migrations (name) values ($1) on conflict do nothing", [n]);
  }
  let chain: Promise<unknown> = Promise.resolve();
  const serial = <T,>(fn: () => Promise<T>): Promise<T> => {
    const run = chain.then(fn, fn);
    chain = run.catch(() => {});
    return run;
  };
  return {
    query: (text, params) => serial(() => direct.query(text, params)),
    tx: (fn) =>
      serial(async () => {
        await pg.exec("begin");
        try {
          const r = await fn(direct);
          await pg.exec("commit");
          return r;
        } catch (e) {
          await pg.exec("rollback");
          throw e;
        }
      }),
  };
}

export async function resetDb() {
  indexedDB.deleteDatabase("/pglite/csuite-preview");
}
