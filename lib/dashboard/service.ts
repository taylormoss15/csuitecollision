/**
 * Everything the dashboard reads and writes. Server only.
 * Scores and dollars come from the scoring engine and leak model (lib/scoring),
 * never from math in components. Every write logs to activity_event.
 */
import "server-only";
import type { Db } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { CONFIG_VERSION, METRICS, type Role } from "@/lib/scoring/config";
import { levelOf, scoreMetric, scoreShop, valueForScore } from "@/lib/scoring/engine";
import { leaksFor, type ShopProfile } from "@/lib/scoring/leaks";
import { buildScorecard, type ScorecardModel } from "@/lib/scorecard";
import { fmtValue } from "@/lib/onboarding/headline";
import { availableFeeds } from "@/lib/onboarding/coverage";
import { listConnections, metricValues, profileOf, type ConnRow } from "@/lib/onboarding/service";
import { suggestTargets, type Suggestion } from "@/lib/onboarding/targets";
import { MAX_TARGETS } from "@/lib/onboarding/plan-catalog";
import { hiddenMetrics } from "@/lib/admin/hidden";
import { GRANTABLE, type MemberRole } from "@/lib/access";
import { HELP, type HelpDef } from "./help-catalog";
import type { Member } from "./context";

const metric = (id: string) => METRICS.find((m) => m.id === id);

/* ------------------------------------------------------------------ shop */

export interface ShopData {
  model: ScorecardModel;
  profile: ShopProfile | null;
  values: Record<string, number>;
  conns: ConnRow[];
  suggestions: Suggestion[];
}

/** Score, leaks, history and connections for one location. */
export async function shopData(db: Db, locationId: string, name: string): Promise<ShopData> {
  const [values, profile, conns, history] = await Promise.all([
    metricValues(db, locationId),
    profileOf(db, locationId),
    listConnections(db, locationId),
    scoreHistory(db, locationId),
  ]);
  const model = buildScorecard({ name, sample: false, values, profile, weekly: history, feeds: availableFeeds(conns) });
  return { model, profile, values, conns, suggestions: suggestTargets(values, profile, { hidden: await hiddenMetrics(db, locationId) }) };
}

export async function scoreHistory(db: Db, locationId: string): Promise<number[]> {
  const rows = await db.query<{ overall: string }>(
    `select overall::text from score_snapshot where location_id = $1 and config_version = $2 and overall is not null order by as_of`,
    [locationId, CONFIG_VERSION],
  );
  return rows.map((r) => Number(r.overall));
}

/* ------------------------------------------------------------------ role tiles */

/** Which config metric owners a member's own screen shows. */
const TILE_OWNERS: Partial<Record<MemberRole, Role[]>> = {
  manager: ["manager"],
  estimator: ["estimator"],
  parts: ["parts"],
  front_desk: ["frontdesk"],
  tech: ["tech"],
  painter: ["tech"],
};

export interface Tile {
  metricId: string;
  name: string;
  value: string | null;
  level: string | null;
  /** Value that earns Established (60) and the Elite line (90), from the anchors. */
  established: string;
  elite: string;
  tone: "ok" | "warn" | "bad" | "wait";
  missing: boolean;
}

export function tilesFor(role: MemberRole, values: Record<string, number>): Tile[] {
  const owners = TILE_OWNERS[role];
  const ms = role === "bookkeeper" ? METRICS.filter((m) => m.area === "financial") : owners ? METRICS.filter((m) => owners.includes(m.owner)) : [];
  return ms.map((m) => {
    const v = values[m.id];
    const score = v == null ? null : scoreMetric(v, m.anchors);
    return {
      metricId: m.id,
      name: m.name,
      value: v == null ? null : fmtValue(m, v),
      level: score == null ? null : levelOf(score).name,
      established: fmtValue(m, valueForScore(60, m.anchors)),
      elite: fmtValue(m, valueForScore(90, m.anchors)),
      tone: score == null ? "wait" : score >= 70 ? "ok" : score >= 50 ? "warn" : "bad",
      missing: v == null,
    };
  });
}

/* ------------------------------------------------------------------ targets */

export interface TargetView {
  id: string;
  metricId: string;
  name: string;
  fromText: string;
  toText: string;
  nowText: string | null;
  pct: number;
  dueOn: string;
  owner: string;
  ownerPersonId: string | null;
  ownerRole: string | null;
  monthly: number;
  lesson: string;
  status: string;
  steps: { id: string; text: string; done: boolean; dueDay: number | null }[];
}

export async function targetsOf(db: Db, locationId: string, values: Record<string, number>, status: "active" | "hit" = "active"): Promise<TargetView[]> {
  const rows = await db.query<{
    id: string; metric_id: string; from_value: string | null; to_value: string | null; due_on: string; owner_role: string | null;
    owner_person_id: string | null; owner_name: string | null; owner_email: string | null; monthly_value_cents: string | null; status: string;
  }>(
    `select t.id, t.metric_id, t.from_value::text, t.to_value::text, t.due_on::text, t.owner_role, t.owner_person_id, p.name as owner_name, p.email as owner_email,
            t.monthly_value_cents::text, t.status
       from target t left join person p on p.id = t.owner_person_id
      where t.location_id = $1 and t.status = $2 order by t.monthly_value_cents desc nulls last, t.created_at`,
    [locationId, status],
  );
  const steps = rows.length
    ? await db.query<{ id: string; ref_id: string; text: string; status: string; due_day: number | null }>(
        `select id, ref_id, text, status, due_day from plan_item where location_id = $1 and ref_id = any($2::text[]) order by due_day nulls last, created_at`,
        [locationId, rows.map((r) => r.id)],
      )
    : [];
  return rows.map((r) => {
    const m = metric(r.metric_id);
    const from = r.from_value == null ? null : Number(r.from_value);
    const to = r.to_value == null ? null : Number(r.to_value);
    const now = values[r.metric_id];
    const pct = from != null && to != null && now != null && to !== from ? Math.max(0, Math.min(100, ((now - from) / (to - from)) * 100)) : 0;
    const f = (v: number | null) => (v == null ? "?" : m ? fmtValue(m, v) : String(v));
    return {
      id: r.id,
      metricId: r.metric_id,
      name: m?.name ?? r.metric_id,
      fromText: f(from),
      toText: f(to),
      nowText: now == null ? null : f(now),
      pct: Math.round(pct),
      dueOn: r.due_on,
      owner: r.owner_name?.split(" ")[0] ?? (r.owner_role ? roleWord(r.owner_role) : "Unassigned"),
      ownerPersonId: r.owner_person_id,
      ownerRole: r.owner_role,
      monthly: Math.round(Number(r.monthly_value_cents ?? 0) / 100),
      lesson: m?.lesson ?? "",
      status: r.status,
      steps: steps.filter((s) => s.ref_id === r.id).map((s) => ({ id: s.id, text: s.text, done: s.status === "done", dueDay: s.due_day })),
    };
  });
}

const roleWord = (r: string) => ({ estimator: "Estimators", parts: "Parts", manager: "Manager", owner: "Owner", frontdesk: "Front desk" })[r] ?? r;

/** Tick a plan step on or off. Allowed with plan_edit, or for the person the step belongs to. */
export async function setStepDone(db: Db, m: Member, itemId: string, done: boolean) {
  const [item] = await db.query<{ owner_person_id: string | null; text: string; owner_role: string | null }>(
    `select pi.owner_person_id, pi.text, t.owner_role from plan_item pi
       left join target t on t.id::text = pi.ref_id
      where pi.id = $1 and pi.location_id = $2`,
    [itemId, m.locationId],
  );
  if (!item) return;
  const cfgRole = m.role === "front_desk" ? "frontdesk" : m.role;
  if (!m.caps.has("plan_edit") && item.owner_person_id !== m.person.id && item.owner_role !== cfgRole) return;
  await db.query(
    "update plan_item set status = $2, done_at = case when $3 then now() end, done_by = case when $3 then $4::uuid end where id = $1",
    [itemId, done ? "done" : "open", done, m.person.id],
  );
  await logActivity(db, {
    orgId: m.orgId, locationId: m.locationId, personId: m.person.id, channel: "web",
    kind: done ? "plan_step_done" : "plan_step_reopened", ref: itemId, meta: { text: item.text },
  });
}

/** Adds a suggested target (same shape as the wizard's), if there's room. */
export async function addTarget(db: Db, m: Member, metricId: string): Promise<string | null> {
  const values = await metricValues(db, m.locationId);
  const profile = await profileOf(db, m.locationId);
  const s = suggestTargets(values, profile, { hidden: await hiddenMetrics(db, m.locationId) }).find((x) => x.metricId === metricId);
  if (!s) return "That target isn't available.";
  return db.tx(async (t) => {
    const [{ n }] = await t.query<{ n: number }>("select count(*)::int as n from target where location_id = $1 and status = 'active'", [m.locationId]);
    if (n >= MAX_TARGETS) return `You already have ${MAX_TARGETS} active targets. Close or drop one first.`;
    const dup = await t.query("select 1 from target where location_id = $1 and status = 'active' and metric_id = $2", [m.locationId, metricId]);
    if (dup.length) return "That's already a target.";
    const owner = await t.query<{ id: string }>(
      "select person_id as id from membership where org_id = $1 and role = $2 and ended_at is null order by created_at limit 1",
      [m.orgId, s.owner === "frontdesk" ? "front_desk" : s.owner],
    );
    const [tg] = await t.query<{ id: string }>(
      `insert into target (location_id, metric_id, from_value, to_value, due_on, owner_person_id, owner_role, monthly_value_cents)
       values ($1, $2, $3, $4, current_date + 90, $5, $6, $7) returning id`,
      [m.locationId, s.metricId, s.from, s.to, owner[0]?.id ?? null, s.owner, s.monthly * 100],
    );
    const items: [string, string, number][] = [
      ...s.steps.map((x): [string, string, number] => ["process", x, 30]),
      ["train", `Train: "${s.lesson}" (${s.trainingSource}) for ${s.ownerLabel.toLowerCase()}`, 30],
      ["target", `Check-in: ${s.metricName} halfway to ${s.toText}`, 60],
      ["target", `Target: ${s.metricName} at ${s.toText}`, 90],
    ];
    for (const [kind, text, day] of items) {
      await t.query(
        "insert into plan_item (location_id, kind, text, due_day, owner_person_id, ref_id) values ($1, $2, $3, $4, $5, $6)",
        [m.locationId, kind, text, day, owner[0]?.id ?? null, tg.id],
      );
    }
    await logActivity(t, {
      orgId: m.orgId, locationId: m.locationId, personId: m.person.id, channel: "web", kind: "target_set",
      meta: { targets: [{ metric: s.metricId, from: s.from, to: s.to, monthly: s.monthly }] },
    });
    return null;
  });
}

/* ------------------------------------------------------------------ outside help */

export interface HelpView extends HelpDef {
  requested: boolean;
}

/** Outside-help suggestions that apply to this shop, from the editable catalog. */
export async function helpFor(db: Db, locationId: string, values: Record<string, number>, conns: ConnRow[]): Promise<HelpView[]> {
  const issues = await db.query<{ issue_type: string }>("select issue_type from data_health_issue where location_id = $1 and resolved_at is null", [locationId]);
  const asked = await db.query<{ ref: string }>(
    "select distinct ref from activity_event where location_id = $1 and kind = 'help_requested' and ref is not null",
    [locationId],
  );
  const feeds = availableFeeds(conns);
  const issueTypes = new Set(issues.map((i) => i.issue_type));
  return HELP.filter((h) => h.applies({ values, feeds, issues: issueTypes })).slice(0, 3).map((h) => ({ ...h, requested: asked.some((a) => a.ref === h.id) }));
}

export async function requestHelp(db: Db, m: Member, helpId: string) {
  const h = HELP.find((x) => x.id === helpId);
  if (!h) return;
  await logActivity(db, {
    orgId: m.orgId, locationId: m.locationId, personId: m.person.id, channel: "web", kind: "help_requested", ref: h.id, meta: { title: h.title },
  });
}

/* ------------------------------------------------------------------ team */

export interface TeamRow {
  membershipId: string;
  personId: string;
  name: string;
  email: string;
  role: MemberRole | string;
  grants: string[];
  lastSeen: string | null;
  lessonsDone: number;
  lessonsOpen: number;
  oldestUnopenedDays: number | null;
  pending: boolean;
}

export async function teamOf(db: Db, orgId: string): Promise<TeamRow[]> {
  const rows = await db.query<{
    membership_id: string; person_id: string; name: string | null; email: string; role: string; grants: string[] | null;
    last_seen: string | null; done: number; open: number; unopened_days: number | null;
  }>(
    `select m.id as membership_id, p.id as person_id, p.name, p.email, m.role, m.grants,
            (select max(at)::text from activity_event a where a.person_id = p.id and a.channel = 'web') as last_seen,
            (select count(*)::int from lesson_assignment la where la.person_id = p.id and la.completed_at is not null) as done,
            (select count(*)::int from lesson_assignment la where la.person_id = p.id and la.completed_at is null) as open,
            (select (current_date - min(la.assigned_at)::date)::int from lesson_assignment la where la.person_id = p.id and la.opened_at is null) as unopened_days
       from membership m join person p on p.id = m.person_id
      where m.org_id = $1 and m.ended_at is null
      order by (m.role = 'owner') desc, m.created_at`,
    [orgId],
  );
  return rows.map((r) => ({
    membershipId: r.membership_id,
    personId: r.person_id,
    name: r.name ?? r.email,
    email: r.email,
    role: r.role,
    grants: r.grants ?? [],
    lastSeen: r.last_seen,
    lessonsDone: r.done,
    lessonsOpen: r.open,
    oldestUnopenedDays: r.unopened_days,
    pending: !r.last_seen,
  }));
}

/** Owner switches extras on or off for one person. Owners' own access can't be changed here. */
export async function setGrants(db: Db, m: Member, membershipId: string, grants: string[]) {
  if (!m.caps.has("team_manage")) return;
  const clean = [...new Set(grants.filter((g) => (GRANTABLE as string[]).includes(g)))];
  const rows = await db.query<{ person_id: string }>(
    "update membership set grants = $3 where id = $1 and org_id = $2 and role <> 'owner' returning person_id",
    [membershipId, m.orgId, clean],
  );
  if (!rows.length) return;
  await logActivity(db, {
    orgId: m.orgId, locationId: m.locationId, personId: m.person.id, channel: "web", kind: "access_changed", ref: rows[0].person_id,
    meta: { grants: clean },
  });
}

/* ------------------------------------------------------------------ lessons */

export async function lessonsOf(db: Db, personId: string) {
  return db.query<{ id: string; title: string; provider: string; assigned_at: string; opened_at: string | null; completed_at: string | null; metric_id: string | null }>(
    `select la.id::text, l.title, l.provider, la.assigned_at::text, la.opened_at::text, la.completed_at::text, la.metric_id
       from lesson_assignment la join lesson l on l.id = la.lesson_id
      where la.person_id = $1 order by la.completed_at nulls first, la.assigned_at desc`,
    [personId],
  );
}

/* ------------------------------------------------------------------ locations */

export interface LocationSummary {
  id: string;
  name: string;
  overall: number | null;
  level: string | null;
  gates: string[];
  provisional: boolean;
  pulse: number | null;
  topLeak: string | null;
  leakTotal: number;
  monthlyROs: number;
}

export async function locationsRollup(db: Db, orgId: string): Promise<LocationSummary[]> {
  const locs = await db.query<{ id: string; name: string }>("select id, name from location where org_id = $1 order by created_at", [orgId]);
  const out: LocationSummary[] = [];
  for (const l of locs) {
    const [values, profile, hist] = await Promise.all([metricValues(db, l.id), profileOf(db, l.id), scoreHistory(db, l.id)]);
    const r = scoreShop(values);
    const leaks = profile ? leaksFor(values, profile) : [];
    out.push({
      id: l.id,
      name: l.name,
      overall: r.overall,
      level: r.level?.name ?? null,
      gates: r.gatesApplied,
      provisional: r.provisional,
      pulse: hist.length >= 5 ? Math.round((hist[hist.length - 1] - hist[hist.length - 5]) * 10) / 10 : null,
      topLeak: leaks[0]?.name ?? null,
      leakTotal: leaks.reduce((s, x) => s + x.monthly, 0),
      monthlyROs: profile?.monthlyROs ?? 0,
    });
  }
  return out.sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1));
}
