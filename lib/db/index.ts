/**
 * Database access. One tiny interface (`query`, `tx`) over two drivers:
 *
 *  - Production / staging: Postgres (Neon) through Cloudflare Hyperdrive, or any
 *    Postgres given by DATABASE_URL, using postgres.js.
 *  - Local development with no DATABASE_URL: PGlite, a real Postgres compiled to
 *    WebAssembly, stored in .data/pglite. Same SQL, zero setup.
 *
 * All SQL in the app is plain parameterised Postgres ($1, $2 ...), so the two
 * drivers are interchangeable and moving off Neon later is a connection-string change.
 */
import "server-only";

export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  /** Run `fn` in one transaction. Nested calls reuse the outer transaction. */
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}

type Driver = "postgres" | "pglite";

let nodeDb: Promise<Db> | null = null;

/** Per-request clients on Workers, keyed by the request's ExecutionContext. */
const perRequest = new WeakMap<object, Promise<Db>>();

async function workerContext(): Promise<{ url: string | null; ctx: object } | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const cf = getCloudflareContext();
    const env = cf.env as unknown as Record<string, { connectionString?: string } | string | undefined>;
    const hd = env.HYPERDRIVE as { connectionString?: string } | undefined;
    return { url: hd?.connectionString ?? process.env.DATABASE_URL ?? null, ctx: cf.ctx as object };
  } catch {
    return null; // not running on Cloudflare (next dev / next start)
  }
}

export async function getDb(): Promise<Db> {
  const db = await openDb();
  // Pick up scoring and action-item rules published in the admin console (cheap, at most every 30 s).
  const { refreshLiveConfig } = await import("@/lib/scoring/live");
  await refreshLiveConfig(db);
  return db;
}

async function openDb(): Promise<Db> {
  const w = await workerContext();
  if (w) {
    // Workers can't share a socket between requests. Hyperdrive pools the real
    // connections, so Cloudflare recommends one small client per request.
    if (!w.url) throw new Error("No database: add a HYPERDRIVE binding or DATABASE_URL.");
    let db = perRequest.get(w.ctx);
    if (!db) {
      db = postgresDb(w.url, true);
      perRequest.set(w.ctx, db);
    }
    return db;
  }
  if (!nodeDb) nodeDb = createNodeDb();
  return nodeDb;
}

export function driverName(): Driver {
  return process.env.DATABASE_URL ? "postgres" : "pglite";
}

async function createNodeDb(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) return postgresDb(url, false);
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_PGLITE !== "1") {
    throw new Error("DATABASE_URL is not set. Set it (or a HYPERDRIVE binding) to a Postgres database.");
  }
  return pgliteDb(process.env.PGLITE_DIR || ".data/pglite");
}

async function postgresDb(url: string, perRequest: boolean): Promise<Db> {
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, {
    max: perRequest ? 1 : 5,
    fetch_types: false,
    prepare: true,
    onnotice: () => {},
  });
  type Sql = typeof sql;
  const wrap = (s: Pick<Sql, "unsafe">, inTx: boolean): Db => ({
    query: async <T,>(text: string, params: unknown[] = []) =>
      (await s.unsafe(text, params as never[])) as unknown as T[],
    tx: async (fn) => {
      if (inTx) return fn(wrap(s, true));
      return (await sql.begin((t) => fn(wrap(t as unknown as Sql, true)))) as never;
    },
  });
  return wrap(sql, false);
}

async function pgliteDb(dir: string): Promise<Db> {
  // Kept out of the Cloudflare bundle: only ever loaded by `next dev` / `next start` in Node.
  const modName = "@electric-sql/pglite";
  const { PGlite } = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ modName)) as typeof import("@electric-sql/pglite");
  const fs = await import("node:fs");
  fs.mkdirSync(dir, { recursive: true });
  const pg = new PGlite(dir);
  await pg.waitReady;
  const { migrate } = await import("./migrate");
  // PGlite runs one statement at a time; serialise everything through one queue.
  let chain: Promise<unknown> = Promise.resolve();
  const serial = <T,>(fn: () => Promise<T>): Promise<T> => {
    const run = chain.then(fn, fn);
    chain = run.catch(() => {});
    return run;
  };
  const direct: Db = {
    query: async <T,>(text: string, params: unknown[] = []) =>
      (await pg.query<T>(text, params.map(pgliteParam))).rows,
    tx: (fn) => fn(direct),
  };
  await migrate(direct, (sql) => pg.exec(sql).then(() => undefined));
  const db: Db = {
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
  return db;
}

/** PGlite wants arrays and objects as JS values; JSON objects must be strings for jsonb params. */
function pgliteParam(v: unknown) {
  if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof Uint8Array)) {
    return JSON.stringify(v);
  }
  return v;
}

/** jsonb parameter helper: pass the JSON as text and cast in SQL with $n::text::jsonb (identical in both drivers). */
export const json = (v: unknown) => JSON.stringify(v ?? null);
