import type { Db } from "@/lib/db";
import { appEnv } from "@/lib/app-env";
import { confirmCheckout, getSubscription, hasPaidAccess, termsOf } from "@/lib/billing";
import { fmtDate, fmtMoney, PLANS, planById, priceFor, reminderDate, trialEndFor, trialLabel } from "@/lib/billing/plans";
import { firstName, listLocations, metricValues, profileOf, type Ctx } from "@/lib/onboarding/service";
import { leaksFor } from "@/lib/scoring/leaks";
import { Chip, PageTitle } from "@/components/app/ui";
import { StepNav } from "./StepNav";
import { PlanPicker } from "./PlanPicker";

export async function TrialStep({ ctx, db, checkout }: { ctx: Ctx; db: Db; checkout?: string }) {
  let error: string | null = null;
  if (checkout && appEnv.billingMode() === "stripe") {
    try {
      await confirmCheckout(db, { orgId: ctx.orgId, orgName: ctx.orgName, personId: ctx.person.id, email: ctx.person.email, firstName: firstName(ctx.person), locations: 1 }, checkout);
    } catch {
      error = "We couldn't confirm your free trial with the payment provider yet. Refresh in a minute.";
    }
  }
  const sub = await getSubscription(db, ctx.orgId);
  const paid = hasPaidAccess(sub);
  const values = await metricValues(db, ctx.locationId);
  const profile = await profileOf(db, ctx.locationId);
  const leaks = profile ? leaksFor(values, profile) : [];
  const total = leaks.reduce((s, l) => s + l.monthly, 0);
  const locations = ctx.orgKind === "mso" ? Math.max(1, (await listLocations(db, ctx.orgId)).length) : 1;
  const terms = termsOf(sub);
  const defaultPlan = ctx.orgKind === "mso" ? "mso" : "csuite";
  const offers = Object.fromEntries(
    PLANS.map((p) => {
      const ends = trialEndFor(p, terms);
      const price = priceFor(p, terms, locations);
      return [p.id, { ...price, standardCents: p.priceCents, trialLabel: trialLabel(p, terms), reminderOn: fmtDate(reminderDate(ends)), firstChargeOn: fmtDate(ends) }];
    }),
  );
  const label = trialLabel(planById(sub?.status === "trialing" ? sub.plan : defaultPlan), terms);
  const trialEnds = sub?.trial_ends_at ? new Date(sub.trial_ends_at) : new Date();
  const pilotLine = offers.csuite.pilot ? ` As a pilot shop you get ${offers.csuite.trialLabel}, then ${fmtMoney(offers.csuite.unitCents)} a month instead of ${fmtMoney(offers.csuite.standardCents)}.` : "";

  return (
    <>
      <PageTitle
        title={`Start your ${label}`}
        lede={
          leaks.length
            ? `Your scorecard is free, for good. The intelligence is what fixes the leaks: all ${leaks.length} leaks (about $${total.toLocaleString("en-US")} a month), who owns each one, the plan, the lessons and the follow-up.${pilotLine} Cancel any time in one click.`
            : `Your scorecard is free, for good. The intelligence is what fixes the leaks: the full leak list, who owns each one, the plan, the lessons and the follow-up.${pilotLine} Cancel any time in one click.`
        }
      />
      {paid && sub ? (
        <div className="rounded-card bg-green-soft p-5">
          <Chip tone="ok">{label[0].toUpperCase() + label.slice(1)} started · {planById(sub.plan)?.name}</Chip>
          <p className="mt-3">
            Nothing charged today. Reminder email on <b>{fmtDate(reminderDate(trialEnds))}</b>, 3 business days before your first charge of{" "}
            <b>{fmtMoney(Number(sub.plan_price_cents ?? 0))}</b> on <b>{fmtDate(trialEnds)}</b>. Cancel any time from your account page.
          </p>
        </div>
      ) : (
        <PlanPicker
          plans={PLANS}
          offers={offers}
          defaultPlan={defaultPlan}
          locations={locations}
          stripe={appEnv.billingMode() === "stripe"}
        />
      )}
      {error && <p className="mt-4 text-alert">{error}</p>}
      <StepNav step="trial" label={paid ? "Continue" : "Not now: stay on the free scorecard"} />
    </>
  );
}
