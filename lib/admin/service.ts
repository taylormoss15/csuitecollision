/**
 * Admin console reads and writes. Every staff action is logged to
 * activity_event (kind admin_*), and every message to a shop goes through
 * lib/email, which logs it too.
 */
import "server-only";
import { json, type Db } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { sendEmail } from "@/lib/email";
import type { Person } from "@/lib/auth";
import { AREAS, CONFIG_VERSION, LEVELS, METRICS, RULES } from "@/lib/scoring/config";
import { scoreShop, type ShopResult } from "@/lib/scoring/engine";
import type { ShopProfile } from "@/lib/scoring/leaks";
import { DATA_ISSUES, TARGETS } from "@/lib/onboarding/plan-catalog";
import { suggestTargets } from "@/lib/onboarding/targets";
import { fmtValue } from "@/lib/onboarding/headline";
import { metricValues, profileOf, tabulate, type Ctx } from "@/lib/onboarding/service";
import { draftFromStoredConfig, liveRuleSettings, parseJson, refreshLiveConfig } from "@/lib/scoring/live";
import {
  diffRules,
  diffScoring,
  expertLabel,
  rulesFromCatalog,
  rulesProblem,
  reviewPlan,
  scoringDraftOf,
  scoringProblem,
  type ExpertDef,
  type IssueWords,
  type ReviewedItem,
  type RulesData,
  type ScoringDraft,
} from "./model";

const metric = (id: string | null | undefined) => METRICS.find((m) => m.id === id);
const fmt = (id: string | null, v: number | null) => {
  const m = metric(id);
  return v == null ? "no value" : m ? fmtValue(m, v) : String(v);
};

async function log(db: Db, staff: Person, kind: string, e: { orgId?: string | null; locationId?: string | null; ref?: string | null; meta?: Record<string, unknown> } = {}) {
  await logActivity(db, { orgId: e.orgId ?? null, locationId: e.locationId ?? null, personId: staff.id, channel: "web", kind, ref: e.ref ?? null, meta: e.meta });
}

/* ------------------------------------------------------------------ shops */

export interface LocationRow {
  id: string;
  name: string;
  org_id: string;
  org_name: string;
}

export async function listLocations(db: Db): Promise<LocationRow[]> {
  return db.query<LocationRow>(
    `select l.id, l.name, l.org_id, o.name as org_name from location l join organization o on o.id = l.org_id
      where exists (select 1 from metric_value v where v.location_id = l.id)
      order by o.name, l.name`,
  );
}

/** Latest stored value per metric, held-out numbers included (the score leaves those out). */
export async function rawValues(db: Db, locationId: string): Promise<Record<string, number>> {
  const rows = await db.query<{ metric_id: string; value: string }>(
    `select distinct on (metric_id) metric_id, value::text from metric_value
      where location_id = $1 and value is not null
      order by metric_id, window_end desc, computed_at desc`,
    [locationId],
  );
  return Object.fromEntries(rows.map((r) => [r.metric_id, Number(r.value)]));
}

export interface ShopReview {
  loc: LocationRow;
  values: Record<string, number>;
  profile: ShopProfile | null;
  result: ShopResult;
  plan: ReviewedItem[];
  decisions: Map<string, "ok" | "hide">;
  openIssues: IssueView[];
}

async function decisionsFor(db: Db, locationId: string) {
  const rows = await db.query<{ metric_id: string; decision: "ok" | "hide" }>("select metric_id, decision from rec_review where location_id = $1", [locationId]);
  return new Map(rows.map((r) => [r.metric_id, r.decision]));
}

export async function reviewShop(db: Db, loc: LocationRow): Promise<ShopReview> {
  const [values, profile, decisions, openIssues] = await Promise.all([
    metricValues(db, loc.id),
    profileOf(db, loc.id),
    decisionsFor(db, loc.id),
    listIssues(db, { locationId: loc.id, open: true }),
  ]);
  const hidden = new Set([...decisions].filter(([, d]) => d === "hide").map(([k]) => k));
  const s = liveRuleSettings();
  const plan = reviewPlan(suggestTargets(values, profile, { hidden }), {
    max: s.max,
    bigPct: s.bigPct,
    monthlySales: profile ? profile.monthlyROs * profile.avgRO : null,
    badMetrics: new Set(openIssues.map((i) => i.metricId).filter((x): x is string => !!x)),
  });
  return { loc, values, profile, result: scoreShop(values), plan, decisions, openIssues };
}

export async function reviewAllShops(db: Db): Promise<ShopReview[]> {
  const locs = await listLocations(db);
  const out: ShopReview[] = [];
  for (const l of locs) out.push(await reviewShop(db, l));
  return out;
}

export async function decideRec(db: Db, staff: Person, locationId: string, metricId: string, decision: "ok" | "hide" | "clear", note = "") {
  const [loc] = await db.query<{ org_id: string }>("select org_id from location where id = $1", [locationId]);
  if (!loc || !metric(metricId)) return;
  if (decision === "clear") await db.query("delete from rec_review where location_id = $1 and metric_id = $2", [locationId, metricId]);
  else
    await db.query(
      `insert into rec_review (location_id, metric_id, decision, note, decided_by) values ($1, $2, $3, $4, $5)
       on conflict (location_id, metric_id) do update set decision = excluded.decision, note = excluded.note, decided_by = excluded.decided_by, decided_at = now()`,
      [locationId, metricId, decision, note || null, staff.id],
    );
  await log(db, staff, `admin_rec_${decision}`, { orgId: loc.org_id, locationId, ref: metricId, meta: note ? { note } : {} });
}

/* ------------------------------------------------------------------ data problems */

export type IssueStatus = "open" | "sent" | "expert" | "fixed" | "dismissed";
export const OPEN_STATUSES: IssueStatus[] = ["open", "sent", "expert"];
export const STATUS_LABEL: Record<IssueStatus, string> = {
  open: "New",
  sent: "Fix steps sent",
  expert: "Expert setup offered",
  fixed: "Fixed",
  dismissed: "Not a problem",
};
export const KIND_LABEL: Record<string, string> = {
  setup: "Setup problem",
  range: "Out of range",
  jump: "Sudden jump",
  stale: "Stale connection",
  thin: "Thin sample",
};

export interface IssueView extends IssueWords {
  id: string;
  locationId: string;
  orgId: string;
  orgName: string;
  kind: string;
  kindLabel: string;
  issueType: string;
  metricId: string | null;
  status: IssueStatus;
  statusLabel: string;
  heldOut: boolean;
  help: string;
  openedAt: string;
  usualExpertId: string | null;
  log: { at: string; what: string; who: string; note: string }[];
}

function wordsFor(r: { kind: string; issue_type: string; metric_id: string | null; evidence: string | null }) {
  const byType = DATA_ISSUES.find((d) => d.type === r.issue_type);
  const byMetric = r.metric_id ? DATA_ISSUES.find((d) => d.blocks.includes(r.metric_id!)) : undefined;
  const def = byType ?? byMetric;
  const m = metric(r.metric_id);
  const problem = r.evidence || def?.title || (m ? `${m.name} looks wrong.` : "Something in the data looks wrong.");
  let cause = def ? `${def.title.charAt(0).toLowerCase()}${def.title.slice(1)}.` : "the number may be mapped to the wrong field in the shop's system.";
  let self = def?.self ?? "Check how this number is recorded in your system, or reply and we'll look at it with you.";
  let help = def?.help ?? "We look at it with them on a short call.";
  if (r.kind === "stale") {
    cause = "the sign-in expired or the connection was switched off.";
    self = "Reconnect it from Connections in the app (about 2 minutes).";
    help = "We walk them through reconnecting on a call.";
  } else if (r.kind === "thin") {
    cause = "not every source for this number is connected yet, so the sample is too small to trust.";
    self = "Connect the missing source in Connections.";
    help = "We set up the missing connection with them.";
  } else if (r.kind === "jump" && !def) {
    cause = "something changed in how the shop records this.";
  }
  return { problem, cause, self, help };
}

/** The expert who usually handles an issue: one whose `handles` names its type, kind or the metric's area. */
function usualExpert(experts: ExpertDef[], r: { kind: string; issue_type: string; metric_id: string | null }) {
  const area = metric(r.metric_id)?.area;
  const keys = [r.issue_type, r.kind, area].filter(Boolean) as string[];
  for (const k of keys) {
    const e = experts.find((x) => x.handles.includes(k));
    if (e) return e.id;
  }
  return experts[0]?.id ?? null;
}

export async function listIssues(db: Db, opts: { locationId?: string; open?: boolean; ids?: string[] } = {}): Promise<IssueView[]> {
  const rows = await db.query<{
    id: string; location_id: string; loc_name: string; org_id: string; org_name: string; kind: string; issue_type: string; metric_id: string | null;
    evidence: string | null; status: IssueStatus; held_out: boolean; opened_at: string;
  }>(
    `select d.id::text, d.location_id, l.name as loc_name, l.org_id, o.name as org_name, d.kind, d.issue_type, d.metric_id, d.evidence,
            d.status, d.held_out, to_char(d.opened_at, 'YYYY-MM-DD') as opened_at
       from data_health_issue d join location l on l.id = d.location_id join organization o on o.id = l.org_id
      where ($1::uuid is null or d.location_id = $1)
        and ($2::boolean is not true or d.status in ('open','sent','expert'))
        and ($3::text[] is null or d.id::text = any($3::text[]))
      order by (d.status in ('open','sent','expert')) desc, d.opened_at desc, d.id desc`,
    [opts.locationId ?? null, opts.open ?? false, opts.ids ?? null],
  );
  if (!rows.length) return [];
  const experts = await listExperts(db);
  const logs = await db.query<{ ref: string; at: string; kind: string; meta: unknown; name: string | null; email: string | null }>(
    `select a.ref, to_char(a.at, 'Mon DD, HH12:MI AM') as at, a.kind, a.meta, p.name, p.email from activity_event a left join person p on p.id = a.person_id
      where a.ref = any($1::text[]) and a.kind like 'admin_issue_%' order by a.id`,
    [rows.map((r) => `data_health_issue:${r.id}`)],
  );
  return rows.map((r) => {
    const w = wordsFor(r);
    const shop = r.org_name === r.loc_name ? r.loc_name : `${r.loc_name}`;
    return {
      id: r.id,
      locationId: r.location_id,
      orgId: r.org_id,
      orgName: r.org_name,
      shop,
      kind: r.kind,
      kindLabel: KIND_LABEL[r.kind] ?? r.kind,
      issueType: r.issue_type,
      metricId: r.metric_id,
      status: r.status,
      statusLabel: STATUS_LABEL[r.status],
      heldOut: r.held_out,
      openedAt: r.opened_at,
      ...w,
      usualExpertId: usualExpert(experts, r),
      log: logs
        .filter((l) => l.ref === `data_health_issue:${r.id}`)
        .map((l) => {
          const meta = parseJson<{ what?: string; note?: string }>(l.meta) ?? {};
          return { at: l.at, what: meta.what ?? l.kind, who: l.name ?? l.email ?? "System", note: meta.note ?? "" };
        }),
    };
  });
}

async function issueOrThrow(db: Db, id: string) {
  const [i] = await listIssues(db, { ids: [id] });
  if (!i) throw new Error("Issue not found");
  return i;
}

async function shopRecipients(db: Db, orgId: string) {
  return db.query<{ id: string; email: string; name: string | null }>(
    `select distinct p.id, p.email, p.name from membership m join person p on p.id = m.person_id
      where m.org_id = $1 and m.ended_at is null and m.role in ('owner','manager')`,
    [orgId],
  );
}

async function setIssue(db: Db, id: string, patch: { status?: IssueStatus; held?: boolean; expertId?: string | null }) {
  await db.query(
    `update data_health_issue set
        status = coalesce($2, status),
        held_out = case when $2 in ('fixed','dismissed') then false else coalesce($3, held_out) end,
        expert_id = case when $4::boolean then $5::uuid else expert_id end,
        resolved_at = case when $2 in ('fixed','dismissed') then now() when $2 in ('open','sent','expert') then null else resolved_at end,
        updated_at = now()
      where id = $1::bigint`,
    [id, patch.status ?? null, patch.held ?? null, patch.expertId !== undefined, patch.expertId ?? null],
  );
}

export interface SendInput {
  issueId: string;
  message: string;
  staffNote: string;
  /** Expert offers only. */
  expertId?: string;
  price?: string;
}

/** Email the shop's owner and managers (and copy the expert, when they have an email). */
export async function sendIssueMessage(db: Db, staff: Person, input: SendInput): Promise<string> {
  const i = await issueOrThrow(db, input.issueId);
  const message = input.message.trim().slice(0, 8000);
  if (!message) return "The message is empty.";
  const expert = input.expertId ? (await listExperts(db)).find((e) => e.id === input.expertId) : undefined;
  if (input.expertId && !expert) return "Pick an expert.";
  const to = await shopRecipients(db, i.orgId);
  if (!to.length) return "This shop has no owner or manager with an email yet.";
  const subject = expert ? `Help fixing a number in your C Suite score` : `A number in your C Suite score needs a fix`;
  for (const r of to) {
    await sendEmail(db, {
      to: r.email,
      personId: r.id,
      orgId: i.orgId,
      locationId: i.locationId,
      ref: `data_health_issue:${i.id}`,
      kind: expert ? "admin_expert_offer_sent" : "admin_fix_steps_sent",
      template: { name: "staff_message", subject, body: message },
    });
  }
  if (expert?.email) {
    await sendEmail(db, {
      to: expert.email,
      orgId: i.orgId,
      locationId: i.locationId,
      ref: `data_health_issue:${i.id}`,
      kind: "admin_expert_copy_sent",
      template: { name: "staff_message", subject: `Copy: setup offer to ${i.shop}`, body: message },
    });
  }
  await setIssue(db, i.id, { status: expert ? "expert" : i.status === "open" ? "sent" : i.status, expertId: expert ? expert.id : undefined });
  await log(db, staff, expert ? "admin_issue_expert_offered" : "admin_issue_fix_sent", {
    orgId: i.orgId,
    locationId: i.locationId,
    ref: `data_health_issue:${i.id}`,
    meta: {
      what: expert ? `Expert setup offered: ${expertLabel(expert)}${input.price ? ` at ${input.price}` : ""}` : "Fix steps sent",
      note: input.staffNote.trim().slice(0, 2000),
      to: to.map((r) => r.email),
      price: input.price ?? null,
    },
  });
  return "";
}

export async function changeIssue(db: Db, staff: Person, issueId: string, action: "fixed" | "dismissed" | "reopen" | "hold" | "unhold", note = "") {
  const i = await issueOrThrow(db, issueId);
  const what = { fixed: "Marked fixed", dismissed: "Marked not a problem", reopen: "Reopened", hold: "Held out of the score", unhold: "Put back in the score" }[action];
  if (action === "hold" || action === "unhold") await setIssue(db, i.id, { held: action === "hold" });
  else await setIssue(db, i.id, { status: action === "reopen" ? "open" : action });
  await log(db, staff, `admin_issue_${action}`, { orgId: i.orgId, locationId: i.locationId, ref: `data_health_issue:${i.id}`, meta: { what, note } });
  // Holding a number out (or putting it back) changes the score now.
  if (i.metricId && (action !== "reopen" || i.heldOut)) await rescoreLocation(db, i.locationId);
}

/* ------------------------------------------------------------------ data checks */

/**
 * Looks for numbers we shouldn't trust: outside the normal range, a sudden
 * jump between windows, a connection that hasn't synced in 3 days, and samples
 * below the metric's minimum. Opens one issue per problem; never re-opens one
 * staff marked "not a problem".
 */
export async function runDataChecks(db: Db, staff: Person | null): Promise<{ opened: number }> {
  const ranges = await listRanges(db);
  const locs = await db.query<{ id: string; org_id: string }>("select id, org_id from location");
  let opened = 0;
  const open = async (locationId: string, kind: string, metricId: string | null, value: number | null, evidence: string, issueType: string) => {
    const exists = await db.query(
      `select 1 from data_health_issue where location_id = $1 and kind = $2 and coalesce(metric_id, '') = coalesce($3, '') and coalesce(issue_type, '') = $4
          and status in ('open','sent','expert','dismissed')`,
      [locationId, kind, metricId, issueType],
    );
    if (exists.length) return;
    await db.query(
      `insert into data_health_issue (location_id, issue_type, evidence, blocks, kind, metric_id, found_value) values ($1, $2, $3, $4, $5, $6, $7)`,
      [locationId, issueType, evidence, metricId ? [metricId] : [], kind, metricId, value],
    );
    opened++;
  };
  for (const l of locs) {
    const rows = await db.query<{ metric_id: string; value: string | null; prev: string | null; sample_size: number | null; quality: string }>(
      `select metric_id, value::text, prev::text, sample_size, quality from (
         select metric_id, value, sample_size, quality, row_number() over w as rn, lead(value) over w as prev
           from metric_value where location_id = $1
         window w as (partition by metric_id order by window_end desc, computed_at desc)) x
        where rn = 1`,
      [l.id],
    );
    for (const r of rows) {
      const m = metric(r.metric_id);
      if (!m || r.value == null) continue;
      const v = Number(r.value);
      const range = ranges.find((x) => x.metricId === r.metric_id);
      if (range && ((range.lo != null && v < range.lo) || (range.hi != null && v > range.hi))) {
        await open(l.id, "range", m.id, v, `${m.name} reads ${fmtValue(m, v)}. Normal is ${range.lo == null ? "any" : fmtValue(m, range.lo)} to ${range.hi == null ? "any" : fmtValue(m, range.hi)}.`, `range_${m.id}`);
      }
      if (r.prev != null) {
        const p = Number(r.prev);
        const span = Math.abs(m.anchors[3] - m.anchors[0]);
        if (span > 0 && Math.abs(v - p) > span * 0.5) {
          await open(l.id, "jump", m.id, v, `${m.name} jumped from ${fmtValue(m, p)} to ${fmtValue(m, v)} since the last window.`, `jump_${m.id}`);
        }
      }
      if (r.quality === "low_data" || (r.sample_size != null && r.sample_size < m.minSample)) {
        await open(l.id, "thin", m.id, v, `${m.name} reads ${fmtValue(m, v)} from only ${r.sample_size ?? "a few"} (needs ${m.minSample}).`, `thin_${m.id}`);
      }
    }
    const stale = await db.query<{ category: string; provider: string; days: number }>(
      `select category, provider, floor(extract(epoch from now() - last_sync_at) / 86400)::int as days from connection
        where location_id = $1 and status = 'connected' and last_sync_at < now() - interval '3 days'`,
      [l.id],
    );
    for (const c of stale) {
      await open(l.id, "stale", null, null, `${c.provider} hasn't synced in ${c.days} days.`, `stale_${c.category}`);
    }
  }
  if (staff) await log(db, staff, "admin_data_checks_run", { meta: { opened } });
  return { opened };
}

/* ------------------------------------------------------------------ experts and ranges */

export async function listExperts(db: Db): Promise<ExpertDef[]> {
  const rows = await db.query<{ id: string; name: string; company: string; email: string | null; covers: string; call_length: string; price: string; template: string; handles: string[] }>(
    "select id, name, company, email, covers, call_length, price, template, handles from setup_expert where active order by sort, created_at",
  );
  return rows.map((r) => ({ id: r.id, name: r.name, company: r.company, email: r.email ?? "", covers: r.covers, callLength: r.call_length, price: r.price, template: r.template, handles: r.handles ?? [] }));
}

export async function saveExpert(db: Db, staff: Person, e: Omit<ExpertDef, "id"> & { id?: string }): Promise<string> {
  if (!e.name.trim()) return "Give the expert a name.";
  if (!e.template.trim()) return "The preset message can't be empty.";
  if (e.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.email)) return "That email doesn't look right.";
  const vals = [e.name.trim(), e.company.trim(), e.email.trim() || null, e.covers.trim(), e.callLength.trim(), e.price.trim(), e.template, e.handles];
  if (e.id) {
    await db.query(
      `update setup_expert set name = $2, company = $3, email = $4, covers = $5, call_length = $6, price = $7, template = $8, handles = $9, updated_at = now() where id = $1`,
      [e.id, ...vals],
    );
  } else {
    await db.query(
      `insert into setup_expert (name, company, email, covers, call_length, price, template, handles, sort)
       values ($1, $2, $3, $4, $5, $6, $7, $8, (select coalesce(max(sort), 0) + 1 from setup_expert))`,
      vals,
    );
  }
  await log(db, staff, "admin_expert_saved", { ref: e.id ?? null, meta: { name: e.name, price: e.price } });
  return "";
}

export async function removeExpert(db: Db, staff: Person, id: string) {
  await db.query("update setup_expert set active = false, updated_at = now() where id = $1", [id]);
  await log(db, staff, "admin_expert_removed", { ref: id });
}

export interface RangeDef {
  metricId: string;
  lo: number | null;
  hi: number | null;
}

export async function listRanges(db: Db): Promise<RangeDef[]> {
  const rows = await db.query<{ metric_id: string; lo: string | null; hi: string | null }>("select metric_id, lo::text, hi::text from metric_range order by updated_at, metric_id");
  return rows.map((r) => ({ metricId: r.metric_id, lo: r.lo == null ? null : Number(r.lo), hi: r.hi == null ? null : Number(r.hi) }));
}

export async function saveRange(db: Db, staff: Person, r: RangeDef): Promise<string> {
  if (!metric(r.metricId)) return "Unknown metric.";
  if (r.lo != null && r.hi != null && r.lo > r.hi) return "Low must be below high.";
  await db.query(
    `insert into metric_range (metric_id, lo, hi, updated_by) values ($1, $2, $3, $4)
     on conflict (metric_id) do update set lo = excluded.lo, hi = excluded.hi, updated_by = excluded.updated_by, updated_at = now()`,
    [r.metricId, r.lo, r.hi, staff.id],
  );
  await log(db, staff, "admin_range_saved", { ref: r.metricId, meta: { lo: r.lo, hi: r.hi } });
  return "";
}

export async function removeRange(db: Db, staff: Person, metricId: string) {
  await db.query("delete from metric_range where metric_id = $1", [metricId]);
  await log(db, staff, "admin_range_removed", { ref: metricId });
}

/* ------------------------------------------------------------------ scoring config */

export interface ScoringVersion {
  version: number;
  at: string;
  by: string;
  note: string;
}

export async function scoringVersions(db: Db): Promise<ScoringVersion[]> {
  return db.query<ScoringVersion>(
    `select s.version, to_char(s.effective_from, 'Mon DD, YYYY') as at, coalesce(p.name, p.email, 'Code default') as by, coalesce(s.note, '') as note
       from scoring_config s left join person p on p.id = s.published_by order by s.version desc limit 20`,
  );
}

export async function liveScoring(db: Db): Promise<ScoringDraft> {
  await refreshLiveConfig(db, true);
  return scoringDraftOf();
}

export async function draftOf<T>(db: Db, kind: "scoring" | "rules"): Promise<{ data: T; at: string; by: string } | null> {
  const [r] = await db.query<{ data: unknown; at: string; by: string | null }>(
    `select d.data, to_char(d.updated_at, 'Mon DD, HH12:MI AM') as at, coalesce(p.name, p.email) as by from admin_draft d left join person p on p.id = d.updated_by where d.kind = $1`,
    [kind],
  );
  return r ? { data: parseJson<T>(r.data), at: r.at, by: r.by ?? "" } : null;
}

export async function saveDraft(db: Db, staff: Person, kind: "scoring" | "rules", data: unknown) {
  await db.query(
    `insert into admin_draft (kind, data, updated_by) values ($1, $2::text::jsonb, $3)
     on conflict (kind) do update set data = excluded.data, updated_by = excluded.updated_by, updated_at = now()`,
    [kind, json(data), staff.id],
  );
}

export async function discardDraft(db: Db, staff: Person, kind: "scoring" | "rules") {
  await db.query("delete from admin_draft where kind = $1", [kind]);
  await log(db, staff, `admin_${kind}_draft_discarded`);
}

/** Publishes the scoring draft as a new version and re-scores every shop (history included) under it. */
export async function publishScoring(db: Db, staff: Person, draft: ScoringDraft, note: string): Promise<string> {
  const problem = scoringProblem(draft);
  if (problem) return problem;
  const live = await liveScoring(db);
  const changes = diffScoring(live, draft);
  if (!changes.length) return "Nothing changed.";
  const prev = CONFIG_VERSION;
  const [{ v }] = await db.query<{ v: number }>("select coalesce(max(version), 0) + 1 as v from scoring_config");
  const areas = AREAS.map((a) => ({ ...a, weight: draft.areaWeights[a.id] }));
  const metrics = METRICS.map((m) => ({ ...m, weight: draft.metrics[m.id].weight, anchors: draft.metrics[m.id].anchors }));
  const rules = { ...RULES, gates: { ...RULES.gates, ...draft.gates } };
  await db.query(
    `insert into scoring_config (version, config, effective_from, note, published_by) values ($1, $2::text::jsonb, now(), $3, $4)`,
    [v, json({ LEVELS, AREAS: areas, METRICS: metrics, RULES: rules }), note.trim() || changes.join("; "), staff.id],
  );
  await refreshLiveConfig(db, true);
  await db.query("delete from admin_draft where kind = 'scoring'");
  await log(db, staff, "admin_scoring_published", { ref: String(v), meta: { changes, note } });
  const locs = await db.query<{ id: string }>("select distinct location_id as id from score_snapshot where config_version = $1", [prev]);
  for (const l of locs) {
    await rescoreLocation(db, l.id);
    await carryHistory(db, l.id, prev);
  }
  return "";
}

/** Today's snapshot (and leak estimates) under the live config. */
export async function rescoreLocation(db: Db, locationId: string) {
  // tabulate() only reads the location id from its context.
  await tabulate(db, { locationId } as Ctx);
}

/**
 * Past snapshots under the new version, so trends and the pulse keep working.
 * Re-scored from each snapshot's stored metric values when it has them;
 * otherwise (older rows without values) shifted by today's change.
 */
async function carryHistory(db: Db, locationId: string, prevVersion: number) {
  const rows = await db.query<{ as_of: string; overall: string | null; metrics: unknown }>(
    "select as_of::text, overall::text, metrics from score_snapshot where location_id = $1 and config_version = $2 order by as_of",
    [locationId, prevVersion],
  );
  const today = await db.query<{ overall: string | null }>(
    "select overall::text from score_snapshot where location_id = $1 and config_version = $2 and as_of = current_date",
    [locationId, CONFIG_VERSION],
  );
  const oldToday = rows.find((r) => r.as_of === new Date().toISOString().slice(0, 10));
  const shift = today[0]?.overall != null && oldToday?.overall != null ? Number(today[0].overall) - Number(oldToday.overall) : 0;
  for (const r of rows) {
    const ms = parseJson<Record<string, { value: number | null }>>(r.metrics) ?? {};
    const values = Object.fromEntries(Object.entries(ms).filter(([, x]) => x?.value != null).map(([k, x]) => [k, Number(x.value)]));
    let overall: number | null;
    let level: string | null;
    if (Object.keys(values).length) {
      const res = scoreShop(values);
      overall = res.overall;
      level = res.level?.name ?? null;
    } else {
      overall = r.overall == null ? null : Math.round((Number(r.overall) + shift) * 10) / 10;
      level = overall == null ? null : (LEVELS.find((l) => overall! >= l.min)?.name ?? null);
    }
    await db.query(
      `insert into score_snapshot (location_id, as_of, config_version, overall, level, areas, metrics)
       values ($1, $2::date, $3, $4, $5, '{}', $6::text::jsonb) on conflict (location_id, as_of, config_version) do nothing`,
      [locationId, r.as_of, CONFIG_VERSION, overall, level, json(ms)],
    );
  }
}

/* ------------------------------------------------------------------ action-item rules */

export async function liveRules(db: Db): Promise<RulesData> {
  await refreshLiveConfig(db, true);
  return rulesFromCatalog(TARGETS, liveRuleSettings());
}

export async function rulesVersions(db: Db) {
  return db.query<ScoringVersion>(
    `select r.version, to_char(r.published_at, 'Mon DD, YYYY') as at, coalesce(p.name, p.email, '') as by, coalesce(r.note, '') as note
       from action_rules_version r left join person p on p.id = r.published_by order by r.version desc limit 20`,
  );
}

export async function publishRules(db: Db, staff: Person, draft: RulesData, note: string): Promise<string> {
  const problem = rulesProblem(draft);
  if (problem) return problem;
  const live = await liveRules(db);
  const changes = diffRules(live, draft);
  if (!changes.length) return "Nothing changed.";
  const [{ v }] = await db.query<{ v: number }>("select coalesce(max(version), 0) + 1 as v from action_rules_version");
  const clean: RulesData = {
    settings: draft.settings,
    rules: draft.rules.map((r) => ({ ...r, name: r.name.trim(), lesson: r.lesson.trim(), trainingLink: r.trainingLink.trim(), steps: r.steps.map((x) => x.trim()).filter(Boolean) })),
  };
  await db.query("insert into action_rules_version (version, data, published_by, note) values ($1, $2::text::jsonb, $3, $4)", [
    v,
    json(clean),
    staff.id,
    note.trim() || changes.join("; "),
  ]);
  await refreshLiveConfig(db, true);
  await db.query("delete from admin_draft where kind = 'rules'");
  await log(db, staff, "admin_rules_published", { ref: String(v), meta: { changes, note } });
  return "";
}

/* ------------------------------------------------------------------ staff */

export async function listStaff(db: Db) {
  return db.query<{ person_id: string; name: string | null; email: string; role: string; added_at: string }>(
    `select s.person_id, p.name, p.email, s.role, to_char(s.added_at, 'Mon DD, YYYY') as added_at
       from staff_member s join person p on p.id = s.person_id order by s.added_at`,
  );
}

export async function addStaff(db: Db, staff: Person, email: string, name: string): Promise<string> {
  const e = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return "Enter a valid email.";
  let [p] = await db.query<{ id: string }>("select id from person where email = $1", [e]);
  if (!p) [p] = await db.query<{ id: string }>("insert into person (email, name) values ($1, $2) returning id", [e, name.trim() || null]);
  await db.query("insert into staff_member (person_id, added_by) values ($1, $2) on conflict (person_id) do nothing", [p.id, staff.id]);
  await log(db, staff, "admin_staff_added", { ref: p.id, meta: { email: e } });
  return "";
}

export async function removeStaff(db: Db, staff: Person, personId: string): Promise<string> {
  if (personId === staff.id) return "You can't remove yourself.";
  await db.query("delete from staff_member where person_id = $1", [personId]);
  await log(db, staff, "admin_staff_removed", { ref: personId });
  return "";
}

export { fmt as fmtMetric };
