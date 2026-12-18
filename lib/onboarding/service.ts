/**
 * Everything the onboarding wizard reads and writes. Server only.
 * Tables and rules: docs/demo-build/DATA-MODEL.md and db/migrations.
 */
import "server-only";
import { json, type Db } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { sendEmail } from "@/lib/email";
import { createLinkToken, membershipsOf, type Person } from "@/lib/auth";
import { appEnv } from "@/lib/app-env";
import { PILOT } from "@/lib/billing/plans";
import { AREAS, CONFIG_VERSION, LEVELS, METRICS, RULES } from "@/lib/scoring/config";
import { scoreShop, type ShopResult } from "@/lib/scoring/engine";
import { leaksFor, LEAK_MODEL_VERSION, type ShopProfile } from "@/lib/scoring/leaks";
import { findCategory, findProvider, feedsOf, START_FIRST, type ConnectMethod } from "./providers";
import { SAMPLE_ISSUES, SAMPLE_PROFILE, SAMPLE_PULL, SAMPLE_VALUES } from "@/lib/connectors/sample";
import { LEVEL_MIDPOINT, levelRanges } from "./headline";
import type { StepId } from "./steps";
import { DATA_ISSUES } from "./plan-catalog";
import type { Suggestion } from "./targets";
import { ROLE_OPTIONS, roleLabel } from "./roles";

export type OrgKind = "shop" | "mso" | "partner";

export interface Ctx {
  person: Person;
  orgId: string;
  orgName: string;
  orgKind: OrgKind;
  locationId: string;
  locationName: string;
  emailDomain: string | null;
  step: StepId;
  data: OnboardingData;
  completedAt: string | null;
}

export interface OnboardingData {
  picked?: string[];
  scoreEmailSent?: boolean;
  partnerCallRequested?: boolean;
}

export const firstName = (p: { name: string | null; email: string }) => (p.name?.trim().split(/\s+/)[0] || p.email.split("@")[0]);

/* ------------------------------------------------------------------ context */

/** The owner's onboarding context, or null when the person owns no organization. */
export async function getCtx(db: Db, person: Person): Promise<Ctx | null> {
  const rows = await db.query<{
    org_id: string; org_name: string; org_kind: OrgKind; location_id: string; location_name: string; email_domain: string | null;
    step: StepId; data: OnboardingData; completed_at: string | null;
  }>(
    `select o.id as org_id, o.name as org_name, o.kind as org_kind, l.id as location_id, l.name as location_name, l.email_domain,
            ob.step, ob.data, ob.completed_at::text
       from membership m
       join organization o on o.id = m.org_id
       join onboarding ob on ob.org_id = o.id
       join location l on l.id = ob.location_id
      where m.person_id = $1 and m.role = 'owner' and m.ended_at is null
      order by m.created_at limit 1`,
    [person.id],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    person,
    orgId: r.org_id,
    orgName: r.org_name,
    orgKind: r.org_kind,
    locationId: r.location_id,
    locationName: r.location_name,
    emailDomain: r.email_domain,
    step: r.step,
    data: r.data ?? {},
    completedAt: r.completed_at,
  };
}

export async function setStep(db: Db, ctx: Ctx, step: StepId) {
  if (ctx.step === step) return;
  await db.query("update onboarding set step = $2 where org_id = $1", [ctx.orgId, step]);
  await logActivity(db, { orgId: ctx.orgId, locationId: ctx.locationId, personId: ctx.person.id, channel: "web", kind: "onboarding_step", ref: step });
}

export async function patchData(db: Db, ctx: Ctx, patch: Partial<OnboardingData>) {
  await db.query("update onboarding set data = data || $2::text::jsonb where org_id = $1", [ctx.orgId, json(patch)]);
  Object.assign(ctx.data, patch);
}

/**
 * Context for someone who isn't the owner but was sent a link to connect one
 * system (bookkeeper, office manager). Scoped to the location in their membership.
 */
export async function getLocationCtx(db: Db, person: Person, locationId: string): Promise<Ctx | null> {
  const rows = await db.query<{ org_id: string; org_name: string; org_kind: OrgKind; location_name: string; email_domain: string | null }>(
    `select o.id as org_id, o.name as org_name, o.kind as org_kind, l.name as location_name, l.email_domain
       from membership m join organization o on o.id = m.org_id join location l on l.org_id = o.id
      where m.person_id = $1 and l.id = $2 and m.ended_at is null and (m.location_id = l.id or m.location_id is null)
      limit 1`,
    [person.id, locationId],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    person, orgId: r.org_id, orgName: r.org_name, orgKind: r.org_kind, locationId, locationName: r.location_name,
    emailDomain: r.email_domain, step: "connect", data: {}, completedAt: null,
  };
}

/* ------------------------------------------------------------------ account */

export interface AccountInput {
  kind: OrgKind;
  name: string;
  email: string;
  businessName: string;
}

export function validateAccount(i: AccountInput): Partial<Record<keyof AccountInput, string>> {
  const e: Partial<Record<keyof AccountInput, string>> = {};
  if (!["shop", "mso", "partner"].includes(i.kind)) e.kind = "Pick one.";
  if (i.name.trim().length < 2) e.name = "Enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.email.trim())) e.email = "Enter a valid email.";
  if (i.businessName.trim().length < 2) e.businessName = "Enter your business name.";
  return e;
}

const PUBLIC_DOMAINS = new Set(["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "aol.com", "icloud.com", "me.com", "live.com", "msn.com", "comcast.net"]);

/**
 * Creates organization → location → person → owner membership → free scorecard
 * subscription → onboarding row. Returns null when the email already has an
 * account (the caller emails a sign-in link instead of signing them in).
 */
export async function createAccount(db: Db, i: AccountInput) {
  const email = i.email.trim().toLowerCase();
  const existing = await db.query<{ id: string; name: string | null; email: string }>("select id, name, email from person where email = $1", [email]);
  if (existing[0]) return { created: false as const, person: existing[0] };

  return db.tx(async (t) => {
    const domain = email.split("@")[1];
    const [org] = await t.query<{ id: string }>("insert into organization (kind, name) values ($1, $2) returning id", [i.kind, i.businessName.trim()]);
    const [loc] = await t.query<{ id: string }>(
      "insert into location (org_id, name, email_domain) values ($1, $2, $3) returning id",
      [org.id, i.businessName.trim(), PUBLIC_DOMAINS.has(domain) ? null : domain],
    );
    const [person] = await t.query<{ id: string; name: string; email: string }>(
      "insert into person (name, email) values ($1, $2) returning id, name, email",
      [i.name.trim(), email],
    );
    await t.query("insert into membership (person_id, org_id, location_id, role) values ($1, $2, null, 'owner')", [person.id, org.id]);
    await t.query("insert into subscription (org_id, plan, status, pilot, free_months) values ($1, 'scorecard_free', 'free', $2, $3)", [org.id, PILOT.open, PILOT.defaultFreeMonths]);
    await t.query("insert into onboarding (org_id, location_id, step, started_by) values ($1, $2, 'business', $3)", [org.id, loc.id, person.id]);
    // Training: the C Suite LMS is on by default.
    await t.query(
      `insert into connection (org_id, location_id, category, provider, method, status, connected_by)
       values ($1, $2, 'training', 'csuite_lms', 'ours', 'connected', $3)`,
      [org.id, loc.id, person.id],
    );
    await logActivity(t, { orgId: org.id, locationId: loc.id, personId: person.id, channel: "web", kind: "account_created", ref: i.kind });
    return { created: true as const, person, orgId: org.id, locationId: loc.id };
  });
}

export async function updateBusiness(db: Db, ctx: Ctx, kind: OrgKind, businessName: string) {
  await db.query("update organization set kind = $2, name = $3 where id = $1", [ctx.orgId, kind, businessName.trim()]);
  if (ctx.orgKind === "shop" || kind === "shop") {
    await db.query("update location set name = $2 where id = $1", [ctx.locationId, businessName.trim()]);
  }
  if (kind !== ctx.orgKind) {
    await logActivity(db, { orgId: ctx.orgId, personId: ctx.person.id, channel: "web", kind: "business_kind_changed", ref: kind });
  }
}

/* ------------------------------------------------------------------ connections */

export interface ConnRow {
  id: string;
  category: string;
  provider: string;
  method: ConnectMethod;
  status: "connected" | "waiting" | "needs_reconnect" | "uploaded" | "manual" | "off";
  last_sync_at: string | null;
  created_at: string;
  run_started_at: string | null;
  run_finished_at: string | null;
  run_error: string | null;
}

export async function listConnections(db: Db, locationId: string): Promise<ConnRow[]> {
  return db.query<ConnRow>(
    `select c.id, c.category, c.provider, c.method, c.status, c.last_sync_at::text, c.created_at::text,
            r.started_at::text as run_started_at, r.finished_at::text as run_finished_at, r.error as run_error
       from connection c
       left join lateral (select * from sync_run s where s.connection_id = c.id order by s.id desc limit 1) r on true
      where c.location_id = $1 and c.status <> 'off'
      order by c.created_at`,
    [locationId],
  );
}

async function changeStatus(db: Db, ctx: Ctx, connId: string, from: string | null, to: ConnRow["status"], reason: string) {
  await db.query("update connection set status = $2 where id = $1", [connId, to]);
  await db.query("insert into connection_event (connection_id, from_status, to_status, reason) values ($1, $2, $3, $4)", [connId, from, to, reason]);
}

/**
 * Sets a provider's status for this location. Single-choice categories switch
 * off the previous provider; multi-choice categories keep both.
 */
export async function setConnection(db: Db, ctx: Ctx, categoryId: string, providerId: string, status: ConnRow["status"], reason: string) {
  const cat = findCategory(categoryId);
  const prov = findProvider(providerId);
  if (!cat || !prov || !cat.providers.some((p) => p.id === providerId)) throw new Error("Unknown provider");
  return db.tx(async (t) => {
    const existing = await t.query<{ id: string; provider: string; status: string }>(
      "select id, provider, status from connection where location_id = $1 and category = $2 and status <> 'off'",
      [ctx.locationId, categoryId],
    );
    if (!cat.multi) {
      for (const e of existing.filter((x) => x.provider !== providerId)) await changeStatus(t, ctx, e.id, e.status, "off", "switched provider");
    }
    let row = existing.find((x) => x.provider === providerId);
    if (!row) {
      const [c] = await t.query<{ id: string }>(
        `insert into connection (org_id, location_id, category, provider, method, status, connected_by)
         values ($1, $2, $3, $4, $5, $6, $7) returning id`,
        [ctx.orgId, ctx.locationId, categoryId, providerId, prov.connect, status, ctx.person.id],
      );
      await t.query("insert into connection_event (connection_id, from_status, to_status, reason) values ($1, null, $2, $3)", [c.id, status, reason]);
      row = { id: c.id, provider: providerId, status };
    } else if (row.status !== status) {
      await changeStatus(t, ctx, row.id, row.status, status, reason);
    }
    if (status === "connected" || status === "uploaded") {
      // Every new or restored data connection starts a first sync right away.
      await t.query("insert into sync_run (connection_id) values ($1)", [row.id]);
      await t.query("update connection set next_sync_at = now() where id = $1", [row.id]);
    }
    await logActivity(t, {
      orgId: ctx.orgId, locationId: ctx.locationId, personId: ctx.person.id, channel: "web",
      kind: status === "needs_reconnect" ? "connection_broken" : `connection_${status}`, ref: providerId, meta: { category: categoryId, reason },
    });
    return row.id;
  });
}

export async function removeConnection(db: Db, ctx: Ctx, categoryId: string, providerId: string) {
  const rows = await db.query<{ id: string; status: string }>(
    "select id, status from connection where location_id = $1 and category = $2 and provider = $3 and status <> 'off'",
    [ctx.locationId, categoryId, providerId],
  );
  for (const r of rows) await changeStatus(db, ctx, r.id, r.status, "off", "removed by owner");
  if (rows.length) await logActivity(db, { orgId: ctx.orgId, locationId: ctx.locationId, personId: ctx.person.id, channel: "web", kind: "connection_removed", ref: providerId });
}

/* ------------------------------------------------------------------ syncing (stub) */

export interface RunningSync {
  category: string;
  provider: string;
  what: string;
  done: number;
  total: number;
  finished: boolean;
}

/**
 * Stub sync engine. A real connector worker (ARCHITECTURE.md) pulls raw rows and
 * an aggregation job writes metric_value. Until vendor access exists, a sync
 * "takes" STUB_SYNC_SECONDS and then writes the sample shop's values for the
 * metrics this provider feeds, plus the setup problems it would detect.
 */
export async function advanceSyncs(db: Db, locationId: string, opts: { finishNow?: boolean } = {}) {
  const secs = opts.finishNow ? 0 : appEnv.stubSyncSeconds();
  const due = await db.query<{ run_id: string; conn_id: string; category: string; provider: string }>(
    `select r.id::text as run_id, c.id as conn_id, c.category, c.provider
       from sync_run r join connection c on c.id = r.connection_id
      where c.location_id = $1 and r.finished_at is null and c.status in ('connected','uploaded')
        and r.started_at <= now() - ($2 || ' seconds')::interval`,
    [locationId, String(secs)],
  );
  for (const d of due) {
    await db.tx(async (t) => {
      const feeds = new Set(feedsOf(d.provider));
      const metrics = METRICS.filter((m) => feeds.has(m.sources[0]) && SAMPLE_VALUES[m.id] != null);
      for (const m of metrics) {
        await t.query(
          `insert into metric_value (location_id, metric_id, window_kind, window_end, value, sample_size, quality)
           values ($1, $2, $3, current_date, $4, $5, 'ok')
           on conflict (location_id, metric_id, window_kind, window_end) do update set value = excluded.value, computed_at = now(), quality = 'ok'`,
          [locationId, m.id, m.window, SAMPLE_VALUES[m.id], m.minSample * 4],
        );
      }
      if (d.category === "management") {
        await t.query(`update location set meta = meta || jsonb_build_object('profile', $2::text::jsonb) where id = $1`, [locationId, json(SAMPLE_PROFILE)]);
      }
      for (const issue of SAMPLE_ISSUES[d.category] ?? []) {
        const def = DATA_ISSUES.find((x) => x.type === issue.type)!;
        await t.query(
          `insert into data_health_issue (location_id, issue_type, evidence, blocks)
           select $1, $2, $3, array(select jsonb_array_elements_text($4::text::jsonb))
           where not exists (select 1 from data_health_issue where location_id = $1 and issue_type = $2 and resolved_at is null)`,
          [locationId, issue.type, issue.evidence, json(def.blocks)],
        );
      }
      const read = (SAMPLE_PULL[d.category] ?? []).reduce((s, x) => s + x.count, 0);
      await t.query("update sync_run set finished_at = now(), records_read = $2, watermark = now()::text where id = $1::bigint", [d.run_id, read]);
      await t.query(
        "update connection set last_sync_at = now(), next_sync_at = now() + sync_every where id = $1",
        [d.conn_id],
      );
    });
  }
  return due.length;
}

export function runningSyncs(conns: ConnRow[]): RunningSync[] {
  const secs = Math.max(1, appEnv.stubSyncSeconds());
  return conns
    .filter((c) => (c.status === "connected" || c.status === "uploaded") && c.run_started_at)
    .flatMap((c) => {
      const finished = !!c.run_finished_at;
      const frac = finished ? 1 : Math.min(0.97, (Date.now() - Date.parse(c.run_started_at!)) / 1000 / secs);
      return (SAMPLE_PULL[c.category] ?? []).map((p) => ({
        category: c.category,
        provider: c.provider,
        what: p.what,
        total: p.count,
        done: Math.round(p.count * frac),
        finished,
      }));
    });
}

/** Ready to score once every estimating and management connection has finished its first sync. */
export function readyToScore(conns: ConnRow[]) {
  const core = conns.filter((c) => START_FIRST.includes(c.category) && (c.status === "connected" || c.status === "uploaded"));
  return core.length > 0 && core.every((c) => !!c.run_finished_at || !!c.last_sync_at);
}

/* ------------------------------------------------------------------ scoring */

export async function ensureScoringConfig(db: Db) {
  await db.query(
    `insert into scoring_config (version, config, effective_from, note) values ($1, $2::text::jsonb, now(), 'lib/scoring/config.ts')
     on conflict (version) do nothing`,
    [CONFIG_VERSION, json({ LEVELS, AREAS, METRICS, RULES })],
  );
}

export async function metricValues(db: Db, locationId: string): Promise<Record<string, number>> {
  const rows = await db.query<{ metric_id: string; value: string }>(
    `select distinct on (metric_id) metric_id, value::text from metric_value
      where location_id = $1 and quality in ('ok','frozen') and value is not null
        and metric_id not in (  -- numbers staff held out of the score until the shop's data is fixed (admin console)
          select d.metric_id from data_health_issue d
           where d.location_id = $1 and d.held_out and d.metric_id is not null and d.status in ('open','sent','expert'))
      order by metric_id, window_end desc, computed_at desc`,
    [locationId],
  );
  return Object.fromEntries(rows.map((r) => [r.metric_id, Number(r.value)]));
}

export async function profileOf(db: Db, locationId: string): Promise<ShopProfile | null> {
  const [r] = await db.query<{ profile: ShopProfile | null }>("select meta->'profile' as profile from location where id = $1", [locationId]);
  return r?.profile ?? null;
}

export interface Tabulated {
  result: ShopResult;
  values: Record<string, number>;
  leaks: ReturnType<typeof leaksFor>;
  profile: ShopProfile | null;
}

/** Scores the location from its stored metric values and saves a versioned snapshot + leak estimates. */
export async function tabulate(db: Db, ctx: Ctx): Promise<Tabulated> {
  await ensureScoringConfig(db);
  const values = await metricValues(db, ctx.locationId);
  const result = scoreShop(values);
  const profile = await profileOf(db, ctx.locationId);
  const leaks = profile ? leaksFor(values, profile) : [];
  await db.tx(async (t) => {
    await t.query(
      `insert into score_snapshot (location_id, as_of, config_version, overall, level, coverage, provisional, gates_applied, areas, metrics)
       values ($1, current_date, $2, $3, $4, $5, $6, array(select jsonb_array_elements_text($7::text::jsonb)), $8::text::jsonb, $9::text::jsonb)
       on conflict (location_id, as_of, config_version) do update set overall = excluded.overall, level = excluded.level,
         coverage = excluded.coverage, provisional = excluded.provisional, gates_applied = excluded.gates_applied,
         areas = excluded.areas, metrics = excluded.metrics`,
      [
        ctx.locationId, CONFIG_VERSION, result.overall, result.level?.name ?? null, Math.round(result.coverage * 1000) / 1000,
        result.provisional, json(result.gatesApplied),
        json(Object.fromEntries(result.areas.map((a) => [a.id, { score: a.score, level: a.level?.name ?? null, coverage: a.coverage }]))),
        json(Object.fromEntries(result.areas.flatMap((a) => a.metrics.filter((m) => m.value != null).map((m) => [m.metric.id, { value: m.value, score: m.score, level: m.level?.name }])))),
      ],
    );
    await t.query("delete from leak_estimate where location_id = $1 and as_of = current_date", [ctx.locationId]);
    for (const l of leaks) {
      await t.query(
        `insert into leak_estimate (location_id, as_of, leak_type, monthly_cents, model_version, inputs) values ($1, current_date, $2, $3, $4, $5::text::jsonb)`,
        [ctx.locationId, l.id, l.monthly * 100, LEAK_MODEL_VERSION, json({ metric: l.metricId, value: values[l.metricId], profile })],
      );
    }
  });
  return { result, values, leaks, profile };
}

/** Called on wizard page loads and by the cron route: finish due syncs, score, and email once when ready. */
export async function refreshProgress(db: Db, ctx: Ctx) {
  const finished = await advanceSyncs(db, ctx.locationId);
  const conns = await listConnections(db, ctx.locationId);
  const ready = readyToScore(conns);
  let tab: Tabulated | null = null;
  if (ready) {
    tab = await tabulate(db, ctx);
    if (!ctx.data.scoreEmailSent) {
      await patchData(db, ctx, { scoreEmailSent: true });
      await sendEmail(db, {
        to: ctx.person.email,
        orgId: ctx.orgId,
        locationId: ctx.locationId,
        personId: ctx.person.id,
        template: {
          name: "score_ready",
          firstName: firstName(ctx.person),
          businessName: ctx.orgName,
          link: await createLinkToken(db, { personId: ctx.person.id, purpose: "login", next: "/onboarding/found" }),
        },
      });
    }
  }
  return { finished, conns, ready, tab };
}

/* ------------------------------------------------------------------ self-rating */

export async function saveGuess(db: Db, ctx: Ctx, metricId: string, level: string | null) {
  const m = METRICS.find((x) => x.id === metricId);
  if (!m) throw new Error("Unknown metric");
  if (level && !(level in LEVEL_MIDPOINT)) throw new Error("Unknown level");
  await ensureScoringConfig(db);
  const range = level ? levelRanges(m).find((r) => r.level === level)?.text ?? null : null;
  await db.query(
    `insert into self_rating (location_id, person_id, metric_id, guessed_level, guessed_range, config_version) values ($1, $2, $3, $4, $5, $6)`,
    [ctx.locationId, ctx.person.id, metricId, level, range, CONFIG_VERSION],
  );
}

export async function getGuesses(db: Db, ctx: Ctx): Promise<Record<string, string | null>> {
  const rows = await db.query<{ metric_id: string; guessed_level: string | null }>(
    `select distinct on (metric_id) metric_id, guessed_level from self_rating
      where location_id = $1 and person_id = $2 order by metric_id, created_at desc, id desc`,
    [ctx.locationId, ctx.person.id],
  );
  return Object.fromEntries(rows.map((r) => [r.metric_id, r.guessed_level]));
}

/* ------------------------------------------------------------------ team */

export { ROLE_OPTIONS, roleLabel };

export interface InviteRow {
  id: string;
  name: string | null;
  email: string;
  role: string;
  location_id: string | null;
  sent_at: string | null;
  accepted_at: string | null;
}

export async function listInvites(db: Db, orgId: string): Promise<InviteRow[]> {
  return db.query<InviteRow>(
    "select id, name, email, role, location_id, sent_at::text, accepted_at::text from invite where org_id = $1 order by sent_at",
    [orgId],
  );
}

/**
 * Invites one person: person (found or created) → membership at the location →
 * invite row → magic-link email straight to their role view. Idempotent per email + org.
 */
export async function invitePerson(
  db: Db,
  ctx: Ctx,
  input: { name: string; email: string; role: string; locationId?: string | null; locationName?: string },
): Promise<{ ok: boolean; error?: string }> {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Check the email address." };
  if (!ROLE_OPTIONS.some((r) => r.id === input.role)) return { ok: false, error: "Pick a role." };
  const locationId = input.locationId ?? ctx.locationId;
  const already = await db.query("select 1 from invite where org_id = $1 and email = $2 and coalesce(location_id, $3) = $3", [ctx.orgId, email, locationId]);
  if (already.length) return { ok: true };

  const { personId, inviteId } = await db.tx(async (t) => {
    let [p] = await t.query<{ id: string }>("select id from person where email = $1", [email]);
    if (!p) [p] = await t.query<{ id: string }>("insert into person (name, email) values ($1, $2) returning id", [input.name.trim() || null, email]);
    const role = input.role === "owner" ? "owner" : input.role;
    await t.query(
      "insert into membership (person_id, org_id, location_id, role) values ($1, $2, $3, $4)",
      [p.id, ctx.orgId, role === "owner" ? null : locationId, role],
    );
    const [inv] = await t.query<{ id: string }>(
      "insert into invite (org_id, location_id, email, name, role, token_hash, sent_at) values ($1, $2, $3, $4, $5, '', now()) returning id",
      [ctx.orgId, locationId, email, input.name.trim() || null, role],
    );
    return { personId: p.id, inviteId: inv.id };
  });
  const link = await createLinkToken(db, { personId, purpose: "invite", inviteId, locationId, next: "/dashboard" });
  // invite.token_hash mirrors the auth_token hash so the invite row stands on its own.
  await db.query("update invite set token_hash = (select token_hash from auth_token where invite_id = $1 order by created_at desc limit 1) where id = $1", [inviteId]);
  await sendEmail(db, {
    to: email,
    orgId: ctx.orgId,
    locationId,
    personId,
    ref: inviteId,
    template: {
      name: "invite",
      firstName: input.name.trim().split(/\s+/)[0] || "there",
      inviterName: ctx.person.name || ctx.person.email,
      businessName: input.locationName || ctx.orgName,
      role: roleLabel(input.role),
      email,
      link,
    },
  });
  return { ok: true };
}

/** "Send to my bookkeeper": a link that opens just one connection card. */
export async function sendConnectRequest(db: Db, ctx: Ctx, categoryId: string, email: string) {
  const cat = findCategory(categoryId);
  if (!cat) throw new Error("Unknown category");
  const res = await invitePerson(db, ctx, { name: "", email, role: "bookkeeper" });
  if (!res.ok) return res;
  const [p] = await db.query<{ id: string }>("select id from person where email = $1", [email.trim().toLowerCase()]);
  const link = await createLinkToken(db, { personId: p.id, purpose: "connect", locationId: ctx.locationId, category: categoryId, next: `/connect/${categoryId}` });
  await sendEmail(db, {
    to: email.trim().toLowerCase(),
    orgId: ctx.orgId,
    locationId: ctx.locationId,
    personId: p.id,
    ref: categoryId,
    template: { name: "connect_request", inviterName: ctx.person.name || ctx.person.email, businessName: ctx.orgName, systemName: cat.name, link },
  });
  return { ok: true };
}

/* ------------------------------------------------------------------ data health */

export interface IssueRow {
  id: string;
  issue_type: string;
  evidence: string | null;
  resolution: "self" | "help" | null;
}

export async function listIssues(db: Db, locationId: string): Promise<IssueRow[]> {
  return db.query<IssueRow>(
    "select id::text, issue_type, evidence, resolution from data_health_issue where location_id = $1 and resolved_at is null and kind = 'setup' order by id",
    [locationId],
  );
}

export async function setIssueResolution(db: Db, ctx: Ctx, issueId: string, how: "self" | "help") {
  await db.query("update data_health_issue set resolution = $3 where id = $1::bigint and location_id = $2", [issueId, ctx.locationId, how]);
  await logActivity(db, { orgId: ctx.orgId, locationId: ctx.locationId, personId: ctx.person.id, channel: "web", kind: "data_fix_chosen", ref: issueId, meta: { how } });
}

/* ------------------------------------------------------------------ MSO locations */

export interface LocationRow {
  id: string;
  name: string;
  system: string | null;
  manager_email: string | null;
  invite_accepted: boolean;
  connected: boolean;
}

export async function listLocations(db: Db, orgId: string): Promise<LocationRow[]> {
  return db.query<LocationRow>(
    `select l.id, l.name, l.meta->>'system' as system,
            (select i.email from invite i where i.location_id = l.id and i.role = 'manager' order by i.sent_at limit 1) as manager_email,
            exists (select 1 from invite i where i.location_id = l.id and i.role = 'manager' and i.accepted_at is not null) as invite_accepted,
            exists (select 1 from connection c where c.location_id = l.id and c.category in ('estimating','management') and c.status = 'connected') as connected
       from location l where l.org_id = $1 order by l.created_at`,
    [orgId],
  );
}

export interface LocationInput {
  name: string;
  address: string;
  system: string;
  managerName: string;
  managerEmail: string;
}

/** Spreadsheet columns: name, address, management system, manager name, manager email (header row optional). */
export function parseLocationsCsv(text: string): LocationInput[] {
  const rows = text.split(/\r?\n/).filter((l) => l.trim()).map(splitCsvLine);
  if (rows.length && /name/i.test(rows[0][0] ?? "") && /system|address|email/i.test(rows[0].join(" "))) rows.shift();
  return rows
    .map((r) => ({ name: r[0] ?? "", address: r[1] ?? "", system: r[2] ?? "", managerName: r[3] ?? "", managerEmail: r[4] ?? "" }))
    .filter((r) => r.name.trim())
    .slice(0, 500);
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { out.push(cur.trim()); cur = ""; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

export async function addLocations(db: Db, ctx: Ctx, rows: LocationInput[]) {
  let invited = 0;
  for (const r of rows) {
    const [loc] = await db.query<{ id: string }>(
      "insert into location (org_id, name, address, email_domain, meta) values ($1, $2, $3::text::jsonb, $4, $5::text::jsonb) returning id",
      [ctx.orgId, r.name.trim(), json({ line: r.address.trim() }), ctx.emailDomain, json({ system: r.system.trim() || null })],
    );
    await logActivity(db, { orgId: ctx.orgId, locationId: loc.id, personId: ctx.person.id, channel: "web", kind: "location_added", ref: r.name.trim() });
    if (r.managerEmail.trim()) {
      const res = await invitePerson(db, ctx, { name: r.managerName, email: r.managerEmail, role: "manager", locationId: loc.id, locationName: r.name.trim() });
      if (res.ok) invited++;
    }
  }
  return { added: rows.length, invited };
}

/* ------------------------------------------------------------------ partner */

export async function requestPartnerCall(db: Db, ctx: Ctx) {
  if (ctx.data.partnerCallRequested) return;
  await patchData(db, ctx, { partnerCallRequested: true });
  await sendEmail(db, {
    to: appEnv.teamEmail(),
    orgId: ctx.orgId,
    personId: ctx.person.id,
    kind: "partner_call_requested",
    template: { name: "partner_call_request", name_: ctx.person.name ?? "", email: ctx.person.email, businessName: ctx.orgName },
  });
}

export async function requestSetupCall(db: Db, ctx: Ctx, providerName: string) {
  await sendEmail(db, {
    to: appEnv.teamEmail(),
    orgId: ctx.orgId,
    locationId: ctx.locationId,
    personId: ctx.person.id,
    kind: "setup_call_requested",
    template: { name: "setup_call_request", name_: ctx.person.name ?? "", email: ctx.person.email, businessName: ctx.orgName, systemName: providerName },
  });
}

export { membershipsOf };

/* ------------------------------------------------------------------ plan */



export async function setPicked(db: Db, ctx: Ctx, picked: string[]) {
  await patchData(db, ctx, { picked });
  await logActivity(db, { orgId: ctx.orgId, locationId: ctx.locationId, personId: ctx.person.id, channel: "web", kind: "targets_picked", meta: { picked } });
}

/**
 * Turns the wizard choices into the 30/60/90 plan: target rows, plan items
 * (train at 30, check-in at 60, target at 90) and one item per data fix.
 * Re-running replaces the onboarding plan rather than duplicating it.
 */
export async function savePlan(db: Db, ctx: Ctx, picks: Suggestion[], issues: { id: string; title: string; resolution: "self" | "help" | null; self: string; help: string }[]) {
  await db.tx(async (t) => {
    await t.query("update target set status = 'dropped' where location_id = $1 and status = 'active'", [ctx.locationId]);
    await t.query("delete from plan_item where location_id = $1 and status = 'open'", [ctx.locationId]);
    for (const p of picks) {
      const owner = await t.query<{ id: string }>(
        `select m.person_id as id from membership m where m.org_id = $1 and m.role = $2 and m.ended_at is null order by m.created_at limit 1`,
        [ctx.orgId, p.owner === "frontdesk" ? "front_desk" : p.owner],
      );
      const [tg] = await t.query<{ id: string }>(
        `insert into target (location_id, metric_id, from_value, to_value, due_on, owner_person_id, owner_role, monthly_value_cents)
         values ($1, $2, $3, $4, current_date + 90, $5, $6, $7) returning id`,
        [ctx.locationId, p.metricId, p.from, p.to, owner[0]?.id ?? null, p.owner, p.monthly * 100],
      );
      const items: [string, string, number][] = [
        ...(p.steps ?? []).map((x): [string, string, number] => ["process", x, 30]),
        ["train", `Train: "${p.lesson}"${p.trainingSource ? ` (${p.trainingSource})` : ""} for ${p.ownerLabel.toLowerCase()}`, 30],
        ["target", `Check-in: ${p.metricName} halfway to ${p.toText}`, 60],
        ["target", `Target: ${p.metricName} at ${p.toText}`, 90],
      ];
      for (const [kind, text, day] of items) {
        await t.query(
          "insert into plan_item (location_id, kind, text, due_day, owner_person_id, ref_id) values ($1, $2, $3, $4, $5, $6)",
          [ctx.locationId, kind, text, day, owner[0]?.id ?? null, tg.id],
        );
      }
    }
    for (const i of issues.filter((x) => x.resolution)) {
      const help = i.resolution === "help";
      await t.query(
        "insert into plan_item (location_id, kind, text, due_day, ref_id) values ($1, $2, $3, 30, $4)",
        [ctx.locationId, help ? "get_help" : "fix_data", help ? `Get help: ${i.help}` : `Fix: ${i.self}`, i.id],
      );
    }
    await logActivity(t, {
      orgId: ctx.orgId, locationId: ctx.locationId, personId: ctx.person.id, channel: "web", kind: "target_set",
      meta: { targets: picks.map((p) => ({ metric: p.metricId, from: p.from, to: p.to, monthly: p.monthly })) },
    });
  });
}

export async function completeOnboarding(db: Db, ctx: Ctx) {
  if (ctx.completedAt) return;
  await db.query("update onboarding set completed_at = now(), step = 'done' where org_id = $1", [ctx.orgId]);
  await logActivity(db, { orgId: ctx.orgId, locationId: ctx.locationId, personId: ctx.person.id, channel: "web", kind: "onboarding_completed" });
}

export async function planItems(db: Db, locationId: string) {
  return db.query<{ kind: string; text: string; due_day: number }>(
    "select kind, text, due_day from plan_item where location_id = $1 and status = 'open' order by due_day, created_at",
    [locationId],
  );
}
