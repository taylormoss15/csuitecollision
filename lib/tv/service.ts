/**
 * Shop TV: the read-only display link and everything the scoreboard shows.
 * Server only. The TV never signs in: a `display` row per location holds the
 * SHA-256 of its token, and the token itself is an HMAC of the row id under
 * APP_SECRET, so the owner can copy the same link again later without us
 * storing it. Revoking (revoked_at) kills the link; a new link is a new row.
 *
 * The TV celebrates the shop and its people and never shows one person's miss:
 * targets carry the role that owns them, not a name, and wins use first names only.
 */
import "server-only";
import type { Db } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { appEnv } from "@/lib/app-env";
import { hmacHex, sha256 } from "@/lib/crypto";
import { METRICS } from "@/lib/scoring/config";
import { scoreMetric, valueForScore } from "@/lib/scoring/engine";
import { fmtValue } from "@/lib/onboarding/headline";
import { shopData, targetsOf } from "@/lib/dashboard/service";
import { productionFor, type Production } from "./production";
import { SAMPLE_HOURS_TODAY, SAMPLE_WINS } from "@/lib/connectors/sample-production";

/* ------------------------------------------------------------------ display link */

export interface DisplayLink {
  id: string;
  url: string;
  createdAt: string;
  lastViewedAt: string | null;
}

const tokenFor = async (displayId: string) => (await hmacHex(appEnv.secret(), `display:${displayId}`)).slice(0, 40);

/** The location's live TV link, or null if it has none (never made, or turned off). */
export async function currentDisplay(db: Db, locationId: string): Promise<DisplayLink | null> {
  const [d] = await db.query<{ id: string; created_at: string; viewed: string | null }>(
    `select d.id, d.created_at::text,
            (select max(at)::text from activity_event a where a.location_id = d.location_id and a.kind = 'tv_viewed' and a.ref = d.id::text) as viewed
       from display d where d.location_id = $1 and d.revoked_at is null order by d.created_at desc limit 1`,
    [locationId],
  );
  if (!d) return null;
  return { id: d.id, url: `${appEnv.baseUrl()}/tv/${await tokenFor(d.id)}`, createdAt: d.created_at, lastViewedAt: d.viewed };
}

/** Has this location ever had a TV link? (Every shop gets one; once turned off it stays off until someone turns it on.) */
export async function everHadDisplay(db: Db, locationId: string) {
  const rows = await db.query("select 1 from display where location_id = $1 limit 1", [locationId]);
  return rows.length > 0;
}

interface Actor {
  orgId: string;
  locationId: string;
  personId: string | null;
}

/** Makes a new link for the location, revoking any live one. */
export async function newDisplay(db: Db, a: Actor, reason: "created" | "replaced" | "turned_on") {
  return db.tx(async (t) => {
    await t.query("update display set revoked_at = now() where location_id = $1 and revoked_at is null", [a.locationId]);
    const [row] = await t.query<{ id: string }>(
      "insert into display (location_id, token_hash, created_by) values ($1, 'pending', $2) returning id",
      [a.locationId, a.personId],
    );
    await t.query("update display set token_hash = $2 where id = $1", [row.id, await sha256(await tokenFor(row.id))]);
    await logActivity(t, { orgId: a.orgId, locationId: a.locationId, personId: a.personId, channel: a.personId ? "web" : "system", kind: `tv_link_${reason}`, ref: row.id });
    return row.id;
  });
}

export async function turnOffDisplay(db: Db, a: Actor) {
  const rows = await db.query<{ id: string }>(
    "update display set revoked_at = now() where location_id = $1 and revoked_at is null returning id",
    [a.locationId],
  );
  if (rows.length) await logActivity(db, { orgId: a.orgId, locationId: a.locationId, personId: a.personId, channel: "web", kind: "tv_link_turned_off", ref: rows[0].id });
}

/** Looks up a TV token. `off` means the link existed but was turned off or replaced. */
export async function displayByToken(db: Db, token: string): Promise<{ id: string; locationId: string; orgId: string; locationName: string } | "off" | null> {
  if (!/^[0-9a-f]{40}$/.test(token)) return null;
  const [d] = await db.query<{ id: string; location_id: string; org_id: string; name: string; revoked_at: string | null }>(
    `select d.id, d.location_id, l.org_id, l.name, d.revoked_at::text from display d join location l on l.id = d.location_id where d.token_hash = $1`,
    [await sha256(token)],
  );
  if (!d) return null;
  if (d.revoked_at) return "off";
  return { id: d.id, locationId: d.location_id, orgId: d.org_id, locationName: d.name };
}

/** Logs that the TV is on, at most once an hour per link (it refreshes every 15 minutes). */
export async function logTvView(db: Db, d: { id: string; locationId: string; orgId: string }) {
  const seen = await db.query(
    "select 1 from activity_event where location_id = $1 and kind = 'tv_viewed' and ref = $2 and at > now() - interval '1 hour' limit 1",
    [d.locationId, d.id],
  );
  if (!seen.length) await logActivity(db, { orgId: d.orgId, locationId: d.locationId, channel: "tv", kind: "tv_viewed", ref: d.id });
}

/* ------------------------------------------------------------------ the board */

export interface TvTarget {
  name: string;
  fromText: string;
  toText: string;
  nowText: string | null;
  pct: number;
  owner: string;
}

export interface TvTile {
  value: string;
  label: string;
  hit: boolean | null;
  sample: boolean;
}

export interface TvWin {
  text: string;
  by: string;
  sample: boolean;
}

export interface TvBoard {
  shopName: string;
  overall: number | null;
  level: string | null;
  provisional: boolean;
  gates: string[];
  toNext: { level: string; points: number } | null;
  pulse: number | null;
  targets: TvTarget[];
  /** Day of the 90-day plan, from the earliest active target. */
  planDay: number | null;
  production: Production;
  today: TvTile[];
  wins: TvWin[];
  wonBack: number;
}

const OWNER_WORD: Record<string, string> = {
  estimator: "Estimators",
  parts: "Parts",
  manager: "Production",
  owner: "Owner",
  frontdesk: "Front desk",
  front_desk: "Front desk",
  tech: "Techs",
  painter: "Paint",
  bookkeeper: "Office",
};

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);

export async function tvBoard(db: Db, locationId: string, shopName: string, now = new Date()): Promise<TvBoard> {
  const shop = await shopData(db, locationId, shopName);
  const r = shop.model.result;
  const [active, hit, production] = await Promise.all([
    targetsOf(db, locationId, shop.values),
    targetsOf(db, locationId, shop.values, "hit"),
    productionFor(db, locationId, shop.profile, now),
  ]);
  const targets = active.slice(0, 3).map((t) => ({
    name: t.name,
    fromText: t.fromText,
    toText: t.toText,
    nowText: t.nowText,
    pct: t.pct,
    owner: (t.ownerRole && OWNER_WORD[t.ownerRole]) ?? "Team",
  }));
  const dues = active.map((t) => t.dueOn).sort();
  const planDay = dues.length ? Math.min(90, Math.max(1, 90 - daysBetween(production.today, dues[0]))) : null;

  return {
    shopName,
    overall: r.overall,
    level: shop.model.earned?.earned ?? r.level?.name ?? null,
    provisional: r.provisional,
    gates: r.gatesApplied,
    toNext: shop.model.toNext,
    pulse: shop.model.pulse?.delta ?? null,
    targets,
    planDay,
    production,
    today: todayTiles(production, shop.values),
    wins: await winsFor(db, locationId),
    wonBack: hit.reduce((s, t) => s + t.monthly, 0),
  };
}

/** Shop-level numbers only: a tile never singles out one person. */
function todayTiles(p: Production, values: Record<string, number>): TvTile[] {
  const tiles: TvTile[] = [];
  const perDay = p.carsTarget && p.workDays ? Math.round(p.carsTarget / p.workDays) : null;
  tiles.push({
    value: perDay ? `${p.deliveredToday} of ${perDay}` : String(p.deliveredToday),
    label: "Cars delivered today",
    hit: perDay ? p.deliveredToday >= perDay : null,
    sample: p.sample,
  });
  tiles.push({
    value: `${SAMPLE_HOURS_TODAY.produced} / ${SAMPLE_HOURS_TODAY.target}`,
    label: "Hours produced today",
    hit: SAMPLE_HOURS_TODAY.produced >= SAMPLE_HOURS_TODAY.target,
    sample: true,
  });
  for (const id of ["touch_time", "calls_answered_pct"]) {
    const m = METRICS.find((x) => x.id === id);
    const v = values[id];
    if (!m || v == null) continue;
    tiles.push({
      value: fmtValue(m, v),
      label: `${m.name} (target ${fmtValue(m, valueForScore(60, m.anchors))})`,
      hit: scoreMetric(v, m.anchors) >= 60,
      sample: false,
    });
  }
  return tiles;
}

/** Approved wins plus good news from the activity log this week, first names only. Topped up with labelled samples. */
async function winsFor(db: Db, locationId: string): Promise<TvWin[]> {
  const rows = await db.query<{ text: string; name: string | null; at: string }>(
    `select w.text, p.name, w.at::text from win w left join person p on p.id = w.person_id
      where w.location_id = $1 and w.approved and w.at > now() - interval '7 days'
     union all
     select case a.kind
              when 'plan_step_done' then 'Finished: ' || coalesce(a.meta->>'text', 'a plan step')
              when 'lesson_completed' then 'Finished a lesson' || coalesce(': ' || (a.meta->>'title'), '')
              when 'target_hit' then 'Hit a target' || coalesce(': ' || (a.meta->>'name'), '')
            end, p.name, a.at::text
       from activity_event a left join person p on p.id = a.person_id
      where a.location_id = $1 and a.kind in ('plan_step_done', 'lesson_completed', 'target_hit') and a.at > now() - interval '7 days'
     order by 3 desc limit 4`,
    [locationId],
  );
  const wins: TvWin[] = rows.map((w) => ({
    text: w.text,
    by: `${w.name?.split(" ")[0] ?? "The team"} · ${new Date(w.at).toLocaleDateString("en-US", { weekday: "long" })}`,
    sample: false,
  }));
  for (const s of SAMPLE_WINS) {
    if (wins.length >= 3) break;
    wins.push({ ...s, sample: true });
  }
  return wins;
}
