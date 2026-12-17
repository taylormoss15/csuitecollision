import type { Db } from "@/lib/db";
import { appEnv } from "@/lib/app-env";
import { listConnections, refreshProgress, type Ctx } from "@/lib/onboarding/service";
import { availableFeeds, coverageOf } from "@/lib/onboarding/coverage";
import { CONNECT_ORDER } from "@/lib/onboarding/providers";
import { RULES } from "@/lib/scoring/config";
import { PageTitle } from "@/components/app/ui";
import { ConnectCard, type ConnView } from "./ConnectCard";
import { StepNav } from "./StepNav";
import { SampleNotice } from "./SampleNotice";

export function toView(c: Awaited<ReturnType<typeof listConnections>>[number]): ConnView {
  return {
    category: c.category,
    provider: c.provider,
    status: c.status,
    lastSyncAt: c.last_sync_at,
    syncing: !!c.run_started_at && !c.run_finished_at,
  };
}

export async function ConnectStep({ ctx, db }: { ctx: Ctx; db: Db }) {
  await refreshProgress(db, ctx);
  const conns = await listConnections(db, ctx.locationId);
  const cov = coverageOf(availableFeeds(conns));
  const broken = conns.filter((c) => c.status === "needs_reconnect");
  const withFixed = broken.length
    ? coverageOf(availableFeeds(conns.map((c) => (c.status === "needs_reconnect" ? { ...c, status: "connected" as const } : c))))
    : cov;
  const pct = Math.round(cov * 100);
  const official = Math.round(RULES.overallMinCoverageForFinal * 100);
  const views = conns.map(toView);

  return (
    <>
      <PageTitle
        title="What does your shop use?"
        lede="Connect each system right here. You never give us a password. Start with estimating and your management system: we begin crunching 90 days of history the moment they're connected, while you finish the rest."
      />
      <SampleNotice className="-mt-3 mb-5" />
      <div className="grid gap-4 lg:grid-cols-2">
        {CONNECT_ORDER.map((id, i) => (
          <ConnectCard
            key={id}
            categoryId={id}
            conns={views.filter((v) => v.category === id)}
            startHere={i < 2}
            devTools={appEnv.devTools()}
            locationId={ctx.locationId}
            canDelegate
          />
        ))}
      </div>
      <StepNav step="connect" sticky>
        <div>
          <strong>
            We can measure {pct}% of your scorecard
          </strong>
          <div className="mt-0.5 text-sm text-muted-dark">
            {cov >= RULES.overallMinCoverageForFinal
              ? "That's enough for an official score. Each system you add makes it more complete."
              : `Your score is official once we can measure ${official}%. Until then it's marked provisional.`}
            {broken.length > 0 && ` Reconnect to reach ${Math.round(withFixed * 100)}%.`}
          </div>
          <div className="relative mt-2 h-2 max-w-xl rounded-full bg-ink-3" aria-hidden="true">
            <div className="h-full rounded-full bg-green" style={{ width: `${pct}%` }} />
            <div className="absolute -top-1 h-4 w-0.5 bg-white" style={{ left: `${official}%` }} title={`${official}%: official score`} />
          </div>
          <div className="mt-1 max-w-xl text-right text-xs text-muted-dark" style={{ paddingRight: `${100 - official - 6}%` }}>
            {official}%: official score
          </div>
        </div>
      </StepNav>
    </>
  );
}
