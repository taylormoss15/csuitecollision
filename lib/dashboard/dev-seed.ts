/**
 * Development only: fills an organization with a sample team (one person per
 * role), lessons, a closed target and 15 weeks of score history, so every role
 * screen has something to show. Called from /dev/team; never in production.
 */
import "server-only";
import type { Db } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { CONFIG_VERSION, METRICS } from "@/lib/scoring/config";
import { SAMPLE_SHOPS } from "@/lib/scoring/sample-shops";
import type { Person } from "@/lib/auth";
import { advanceSyncs, completeOnboarding, firstName, getCtx, listIssues, savePlan, setConnection, tabulate } from "@/lib/onboarding/service";
import { suggestTargets } from "@/lib/onboarding/targets";
import { DATA_ISSUES } from "@/lib/onboarding/plan-catalog";
import { getSubscription, hasPaidAccess, startStubTrial } from "@/lib/billing";

const TEAM: { name: string; role: string }[] = [
  { name: "Chris Manager", role: "manager" },
  { name: "Pat Office", role: "bookkeeper" },
  { name: "Sam Estimator", role: "estimator" },
  { name: "Alex Parts", role: "parts" },
  { name: "Morgan Desk", role: "front_desk" },
  { name: "Jamie Tech", role: "tech" },
  { name: "Casey Regional", role: "regional" },
];

export async function seedSampleTeam(db: Db, orgId: string, locationId: string, ownerId: string) {
  await db.tx(async (t) => {
    const [{ domain }] = await t.query<{ domain: string | null }>("select email_domain as domain from location where id = $1", [locationId]);
    const host = domain ?? "sample-shop.test";
    for (const p of TEAM) {
      const email = `${p.role}.${orgId.slice(0, 6)}@${host}`;
      const [person] = await t.query<{ id: string }>(
        "insert into person (name, email) values ($1, $2) on conflict (email) do update set name = excluded.name returning id",
        [p.name, email],
      );
      const exists = await t.query("select 1 from membership where person_id = $1 and org_id = $2 and ended_at is null", [person.id, orgId]);
      if (!exists.length) {
        await t.query("insert into membership (person_id, org_id, location_id, role) values ($1, $2, $3, $4)", [
          person.id, orgId, p.role === "regional" ? null : locationId, p.role,
        ]);
      }
    }
    // Lessons keyed by metric (from config), assigned to whoever owns each red metric.
    for (const m of METRICS.filter((x) => ["supplement_ratio_pct", "parts_gp_pct", "touch_time", "leakage_capture_pct", "promise_hit_pct"].includes(x.id))) {
      const id = `csuite_${m.id}`;
      await t.query("insert into lesson (id, provider, title, metric_ids) values ($1, 'csuite', $2, $3) on conflict (id) do nothing", [id, m.lesson, [m.id]]);
      const role = m.owner === "frontdesk" ? "front_desk" : m.owner;
      const who = await t.query<{ person_id: string }>("select person_id from membership where org_id = $1 and role = $2 and ended_at is null limit 1", [orgId, role]);
      if (!who.length) continue;
      const had = await t.query("select 1 from lesson_assignment where person_id = $1 and lesson_id = $2", [who[0].person_id, id]);
      if (had.length) continue;
      const done = m.id === "parts_gp_pct";
      await t.query(
        `insert into lesson_assignment (lesson_id, person_id, location_id, metric_id, assigned_at, opened_at, completed_at)
         values ($1, $2, $3, $4, now() - interval '14 days', $5, $6)`,
        [id, who[0].person_id, locationId, m.id, m.id === "leakage_capture_pct" ? null : new Date(Date.now() - 10 * 864e5), done ? new Date(Date.now() - 5 * 864e5) : null],
      );
    }
    // One target already won, for the "Won back" panel.
    const won = await t.query("select 1 from target where location_id = $1 and status = 'hit'", [locationId]);
    if (!won.length) {
      await t.query(
        `insert into target (location_id, metric_id, from_value, to_value, due_on, owner_role, monthly_value_cents, status)
         values ($1, 'credits_over_30_pct', 7.2, 4.5, current_date - 25, 'parts', 315000, 'hit')`,
        [locationId],
      );
    }
    // 15 weeks of history before today's score, so pulse and trend have something to show.
    const weekly = SAMPLE_SHOPS.find((s) => s.id === "ridgeline")!.weekly.slice(0, -1);
    for (let i = 0; i < weekly.length; i++) {
      await t.query(
        `insert into score_snapshot (location_id, as_of, config_version, overall, areas, metrics)
         values ($1, current_date - ($2::int * 7), $3, $4, '{}', '{}') on conflict do nothing`,
        [locationId, weekly.length - i, CONFIG_VERSION, weekly[i]],
      );
    }
    await logActivity(t, { orgId, locationId, personId: ownerId, channel: "system", kind: "dev_sample_team_added" });
  });
}

/**
 * Development only: finish the owner's setup in one step with the stand-in
 * connectors (CCC estimating and repair workflow, QuickBooks, Gusto), score it,
 * save the top three targets and data fixes, and start the free month.
 */
export async function finishSampleSetup(db: Db, person: Person) {
  const ctx = await getCtx(db, person);
  if (!ctx) return;
  for (const [cat, prov] of [["estimating", "ccc_est"], ["management", "ccc_one"], ["finance", "qbo"], ["hr", "gusto"]] as const) {
    await setConnection(db, ctx, cat, prov, "connected", "dev: finish sample setup");
  }
  await advanceSyncs(db, ctx.locationId, { finishNow: true });
  const { values, profile } = await tabulate(db, ctx);
  const issues = await listIssues(db, ctx.locationId);
  await savePlan(
    db,
    ctx,
    suggestTargets(values, profile).slice(0, 3),
    issues.map((i) => {
      const def = DATA_ISSUES.find((d) => d.type === i.issue_type);
      return { id: i.id, title: def?.title ?? i.issue_type, resolution: "help" as const, self: def?.self ?? "", help: def?.help ?? "" };
    }),
  );
  const sub = await getSubscription(db, ctx.orgId);
  if (!hasPaidAccess(sub)) {
    await startStubTrial(db, { orgId: ctx.orgId, orgName: ctx.orgName, personId: person.id, email: person.email, firstName: firstName(person), locations: 1 }, "csuite");
  }
  await completeOnboarding(db, ctx);
}
