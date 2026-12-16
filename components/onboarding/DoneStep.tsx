import Link from "next/link";
import type { Db } from "@/lib/db";
import { getSubscription, hasPaidAccess } from "@/lib/billing";
import { planById } from "@/lib/billing/plans";
import { completeOnboarding, listConnections, listInvites, planItems, tabulate, readyToScore, type Ctx } from "@/lib/onboarding/service";
import { Card, Chip, H2, MistCard, PageTitle } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";

export async function DoneStep({ ctx, db }: { ctx: Ctx; db: Db }) {
  await completeOnboarding(db, ctx);
  const conns = await listConnections(db, ctx.locationId);
  const tab = readyToScore(conns) ? await tabulate(db, ctx) : null;
  const sub = await getSubscription(db, ctx.orgId);
  const paid = hasPaidAccess(sub);
  const items = await planItems(db, ctx.locationId);
  const invites = await listInvites(db, ctx.orgId);
  const targets = items.filter((i) => i.due_day === 90);
  const broken = conns.filter((c) => c.status === "needs_reconnect");

  return (
    <>
      <PageTitle title="You're set" lede="Here's what happens next." />
      <div className="grid gap-4 md:grid-cols-3">
        <MistCard>
          <div className="text-sm text-muted">Score</div>
          {tab?.result.overall != null ? (
            <div className="mt-1 flex items-baseline gap-3">
              <span className="tabular text-5xl font-medium">{tab.result.overall}</span>
              <Chip tone="ok">{tab.result.level?.name}</Chip>
            </div>
          ) : (
            <p className="mt-1">Still crunching. We&apos;ll email you when it&apos;s ready.</p>
          )}
          {tab && (
            <p className="mt-2 text-sm text-muted">
              {Math.round(tab.result.coverage * 100)}% measured{tab.result.provisional ? " · Provisional" : ""}.
              {broken.length ? " Reconnect to unfreeze the scores that use it." : ""}
            </p>
          )}
        </MistCard>
        <Card>
          <H2>{paid ? `${targets.length} targets` : "Free scorecard"}</H2>
          {paid ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {targets.map((t) => (
                <li key={t.text}>{t.text.replace(/^Target: /, "")}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">Start your free month any time to unlock the full leak list and your plan.</p>
          )}
        </Card>
        <Card>
          <H2>Coming up</H2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li>
              {invites.length} teammate{invites.length === 1 ? " has" : "s have"} a sign-in link
            </li>
            <li>Tomorrow 6:45 AM: your first morning email</li>
            {paid && sub && (
              <>
                <li>{planById(sub.plan)?.name} free month: reminder 3 business days before the first bill</li>
                <li>This week: kickoff call with Mike</li>
              </>
            )}
            <li>Day 30: first check-in on your targets</li>
          </ul>
        </Card>
      </div>
      <div className="mt-10 flex flex-wrap items-center gap-3">
        <span className={buttonClass({ variant: "primary", className: "pointer-events-none opacity-50" })} aria-disabled="true">
          Go to my scoreboard
        </span>
        <span className="text-sm text-muted">The scoreboard is the next piece we build.</span>
        <Link href="/onboarding/connect" className="ml-auto text-sm underline underline-offset-2">
          Change connections
        </Link>
        <Link href="/account" className="text-sm underline underline-offset-2">
          Account and billing
        </Link>
      </div>
    </>
  );
}
