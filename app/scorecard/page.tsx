import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app/ui";
import { ScorecardView } from "@/components/scorecard/ScorecardView";
import { SampleNotice } from "@/components/onboarding/SampleNotice";
import { optionalCtx } from "@/lib/onboarding/session";
import { listConnections, metricValues, profileOf } from "@/lib/onboarding/service";
import { availableFeeds } from "@/lib/onboarding/coverage";
import { getSubscription, hasPaidAccess } from "@/lib/billing";
import { buildScorecard } from "@/lib/scorecard";
import { CONFIG_VERSION } from "@/lib/scoring/config";
import { appEnv } from "@/lib/app-env";
import { listEvents } from "@/lib/event-store";
import { EventForm } from "@/components/scorecard/EventForm";
import { removeEventAction } from "./actions";

export const metadata: Metadata = { title: "Scorecard", robots: { index: false } };
export const dynamic = "force-dynamic";

/** The signed-in owner's scorecard, from their stored metric values and score history. */
export default async function Scorecard() {
  const { db, ctx } = await optionalCtx();
  if (!ctx) redirect("/signin");
  const [values, profile, conns, sub, events] = await Promise.all([
    metricValues(db, ctx.locationId),
    profileOf(db, ctx.locationId),
    listConnections(db, ctx.locationId),
    getSubscription(db, ctx.orgId),
    listEvents(db, ctx.locationId),
  ]);
  const history = await db.query<{ overall: string; on: string }>(
    `select overall::text, to_char(as_of, 'YYYY-MM-DD') as "on" from score_snapshot where location_id = $1 and config_version = $2 and overall is not null order by as_of`,
    [ctx.locationId, CONFIG_VERSION],
  );
  const m = buildScorecard({
    name: ctx.locationName,
    sample: false,
    values,
    profile,
    weekly: history.map((h) => Number(h.overall)),
    weekDates: history.map((h) => h.on),
    events,
    feeds: availableFeeds(conns),
  });
  return (
    <div className="min-h-dvh bg-white">
      <AppHeader
        right={
          <>
            {appEnv.devTools() && (
              <Link href="/dev/outbox" className="hidden hover:text-ink sm:inline">
                Dev outbox
              </Link>
            )}
            <Link href="/onboarding/connect" className="hover:text-ink">
              Connections
            </Link>
            <Link href="/account" className="hover:text-ink">
              Account
            </Link>
          </>
        }
      />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8">
        <SampleNotice className="mb-4" />
        <ScorecardView m={m} paid={hasPaidAccess(sub)} connectHref="/onboarding/connect" upgradeHref="/onboarding/trial"
          eventForm={<EventForm today={new Date().toISOString().slice(0, 10)} />}
          removeEventAction={removeEventAction}
        />
      </main>
    </div>
  );
}
