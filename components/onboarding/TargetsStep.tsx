import Link from "next/link";
import type { Db } from "@/lib/db";
import { getSubscription, hasPaidAccess } from "@/lib/billing";
import { listIssues, metricValues, profileOf, type Ctx } from "@/lib/onboarding/service";
import { suggestTargets } from "@/lib/onboarding/targets";
import { DATA_ISSUES, MAX_TARGETS } from "@/lib/onboarding/plan-catalog";
import { Card, H2, PageTitle } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { finishPlanAction } from "@/app/onboarding/actions";
import { TargetPicker, FixPicker } from "./TargetsClient";
import { SampleNotice } from "./SampleNotice";

export async function TargetsStep({ ctx, db }: { ctx: Ctx; db: Db }) {
  const paid = hasPaidAccess(await getSubscription(db, ctx.orgId));
  if (!paid) {
    return (
      <>
        <PageTitle title="Your plan is locked" lede="Targets, owners and lessons come with the free month. Your score and top leak stay free." />
        <div className="flex flex-wrap gap-3">
          <Link href="/onboarding/trial" className={buttonClass({ variant: "green" })}>
            Start your free month
          </Link>
          <form action={finishPlanAction}>
            <button type="submit" className={buttonClass({ variant: "secondary" })}>
              Finish on the free scorecard
            </button>
          </form>
        </div>
      </>
    );
  }
  const values = await metricValues(db, ctx.locationId);
  const profile = await profileOf(db, ctx.locationId);
  const all = suggestTargets(values, profile);
  const picked = ctx.data.picked ?? all.slice(0, MAX_TARGETS).map((s) => s.metricId);
  const issues = (await listIssues(db, ctx.locationId)).flatMap((i) => {
    const def = DATA_ISSUES.find((d) => d.type === i.issue_type);
    return def ? [{ id: i.id, title: def.title, blocks: def.blocksLabel, self: def.self, help: def.help, resolution: i.resolution }] : [];
  });

  if (!all.length) {
    return (
      <>
        <PageTitle title="Pick your first three targets" lede="We need your score before we can suggest targets. Connect estimating and let us finish crunching first." />
        <Link href="/onboarding/found" className={buttonClass({ variant: "primary" })}>
          See what we found
        </Link>
      </>
    );
  }

  return (
    <>
      <PageTitle
        title="Pick your first three targets"
        lede={
          <>
            <b className="text-ink">We&apos;ve checked our top 3 recommendations for you.</b> Keep them and finish, or uncheck one and choose your own from
            &ldquo;View more&rdquo;. Three at a time works best; the rest wait on your next-up list.
          </>
        }
      />
      <SampleNotice className="-mt-3 mb-5" />
      <TargetPicker suggestions={all} picked={picked} max={MAX_TARGETS} issues={issues} />
      {issues.length > 0 && (
        <>
          <H2 className="mt-10">Fix what we can&apos;t measure yet</H2>
          <p className="mt-1 max-w-3xl text-muted">
            These aren&apos;t targets. They&apos;re parts of your business we need to watch but can&apos;t measure correctly until they&apos;re set
            up right. Pick how you want each one handled; both go in your plan.
          </p>
          <div className="mt-3 space-y-3">
            {issues.map((i) => (
              <Card key={i.id}>
                <b>{i.title}</b>
                <p className="text-sm text-muted">Blocks: {i.blocks}.</p>
                <FixPicker issueId={i.id} current={i.resolution} self={i.self} help={i.help} />
              </Card>
            ))}
          </div>
        </>
      )}
      <div className="mt-10 flex flex-wrap gap-3 border-t border-line pt-4">
        <Link href="/onboarding/trial" className={buttonClass({ variant: "secondary" })}>
          Back
        </Link>
        <form action={finishPlanAction} className="ml-auto">
          <button type="submit" className={buttonClass({ variant: "primary" })}>
            Save my plan and finish
          </button>
        </form>
      </div>
    </>
  );
}
