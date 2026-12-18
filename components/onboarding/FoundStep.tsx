import Link from "next/link";
import type { Db } from "@/lib/db";
import { appEnv } from "@/lib/app-env";
import { getGuesses, listIssues, refreshProgress, runningSyncs, type Ctx } from "@/lib/onboarding/service";
import { getSubscription, hasPaidAccess } from "@/lib/billing";
import { findProvider, START_FIRST } from "@/lib/onboarding/providers";
import { DATA_ISSUES } from "@/lib/onboarding/plan-catalog";
import { fmtValue, guessedOverall, headlineMetrics, levelIndex, levelNameOf, levelRanges } from "@/lib/onboarding/headline";
import { levelOf } from "@/lib/scoring/engine";
import { RULES } from "@/lib/scoring/config";
import { availableFeeds, FEED_LABEL } from "@/lib/onboarding/coverage";
import { Bar, Card, Chip, H2, MistCard, PageTitle } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { StepNav } from "./StepNav";
import { SampleNotice } from "./SampleNotice";
import { AutoRefresh, DevFinish } from "./FoundClient";

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export async function FoundStep({ ctx, db }: { ctx: Ctx; db: Db }) {
  const { conns, ready, tab } = await refreshProgress(db, ctx);
  const core = conns.filter((c) => START_FIRST.includes(c.category) && ["connected", "uploaded", "waiting"].includes(c.status));

  if (!core.length) {
    return (
      <>
        <PageTitle title="Connect estimating first" lede="Your score starts with your estimates and repair orders. Connect your estimating or management system and we start crunching right away." />
        <Link href="/onboarding/connect" className={buttonClass({ variant: "primary" })}>
          Go to Connect
        </Link>
        <StepNav step="found" />
      </>
    );
  }

  if (!ready || !tab) {
    const rows = runningSyncs(conns);
    const waiting = conns.filter((c) => c.status === "waiting" || c.status === "needs_reconnect");
    return (
      <>
        <AutoRefresh seconds={4} />
        <PageTitle
          title="We're crunching your numbers"
          lede="We're reading 90 days of estimates and repair orders and checking every line against OEM procedures. For most shops this takes a few hours; a big CCC history can take up to a day. You can close this page: we'll email you when your score is ready and you'll pick up right here."
        />
        <Card>
          <ul className="space-y-4">
            {rows.map((r) => (
              <li key={r.provider + r.what} className="grid gap-1 sm:grid-cols-[1fr_auto]">
                <span>
                  {findProvider(r.provider)?.name}: {r.what}
                </span>
                <span className="tabular text-sm text-muted">
                  {r.finished ? "Done" : `${r.done.toLocaleString("en-US")} of ${r.total.toLocaleString("en-US")}`}
                </span>
                <Bar pct={(r.done / Math.max(1, r.total)) * 100} className="sm:col-span-2" />
              </li>
            ))}
            {waiting.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>{findProvider(c.provider)?.name}</span>
                <Chip tone={c.status === "waiting" ? "wait" : "bad"}>{c.status === "waiting" ? "Waiting for approval" : "Needs reconnecting"}</Chip>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">
            We email {ctx.person.email} when it&apos;s done. If your estimating data is already shared with us, this step is instant.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/onboarding/team" className={buttonClass({ variant: "secondary" })}>
              Add your team while you wait
            </Link>
            {appEnv.devTools() && <DevFinish />}
          </div>
        </Card>
        <SampleNotice className="mt-4" />
      </>
    );
  }

  const { result, values, leaks } = tab;
  const guesses = await getGuesses(db, ctx);
  const g = guessedOverall(guesses);
  const paid = hasPaidAccess(await getSubscription(db, ctx.orgId));
  const issues = await listIssues(db, ctx.locationId);
  const total = leaks.reduce((s, l) => s + l.monthly, 0);
  const max = leaks[0]?.monthly ?? 1;
  const financeFrozen = conns.some((c) => c.category === "finance" && c.status === "needs_reconnect");
  const stillComing = conns.filter((c) => c.status === "waiting" || c.status === "needs_reconnect" || (c.run_started_at && !c.run_finished_at));
  const unscored = result.areas.filter((a) => a.score === null);
  const feeds = availableFeeds(conns);

  return (
    <>
      <PageTitle
        title="Here's what we found"
        lede="90 days of your estimates and repair orders, checked line by line. Most shops find at least one area where the numbers disagree with their gut. That's normal, and it's where the money is."
      />
      <SampleNotice className="-mt-3 mb-5" />
      <div className="grid gap-4 sm:grid-cols-2">
        <MistCard>
          <div className="text-sm text-muted">You thought</div>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="tabular text-5xl font-medium">{g != null ? Math.round(g) : "?"}</span>
            <Chip>{g != null ? levelOf(g).name : "Not sure"}</Chip>
          </div>
        </MistCard>
        <MistCard>
          <div className="text-sm text-muted">Your numbers say</div>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="tabular text-5xl font-medium">{result.overall ?? "–"}</span>
            {result.level && <Chip tone="ok">{result.level.name}</Chip>}
          </div>
          <div className="mt-2 text-sm text-muted">
            {Math.round(result.coverage * 100)}% of the scorecard measured
            {result.provisional ? ` · Provisional until ${Math.round(RULES.overallMinCoverageForFinal * 100)}%` : ""}
            {result.gatesApplied.length ? ` · Capped: ${result.gatesApplied.join("; ")}` : ""}
          </div>
        </MistCard>
      </div>

      <Card className="mt-6">
        <H2>Where the money is leaking</H2>
        <p className="mt-1 text-sm text-muted">
          About {money(total)} a month across {leaks.length} leaks · estimates from our leak model
        </p>
        <ul className="mt-4 space-y-2">
          {leaks.map((l, i) => {
            const hidden = i > 0 && !paid;
            return (
              <li
                key={l.id}
                aria-hidden={hidden || undefined}
                className={cn("relative overflow-hidden rounded-control bg-mist px-3 py-2.5", hidden && "select-none blur-[5px]")}
              >
                <span className="absolute inset-y-0 left-0 bg-green-soft" style={{ width: `${(l.monthly / max) * 100}%` }} aria-hidden="true" />
                <span className="relative flex flex-wrap justify-between gap-2">
                  <span>
                    {l.name} <span className="text-sm text-muted">· {l.ownerLabel}</span>
                  </span>
                  <span className="tabular font-medium">{money(l.monthly)}/mo</span>
                </span>
              </li>
            );
          })}
        </ul>
        {!paid && leaks.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-control bg-ink p-4 text-white on-ink">
            <span>See all {leaks.length} leaks, who owns each one, and the plan to fix them.</span>
            <Link href="/onboarding/trial" className={buttonClass({ variant: "green" })}>
              Start your free trial
            </Link>
          </div>
        )}
      </Card>

      <H2 className="mt-10">You vs your numbers</H2>
      <div className="mt-3 divide-y divide-line rounded-card border border-line">
        {headlineMetrics().map(({ area, metric, question }) => {
          const gl = guesses[metric.id] ?? null;
          const v = values[metric.id];
          const ml = v != null ? levelNameOf(metric, v) : null;
          const diff = gl && ml ? levelIndex(ml) - levelIndex(gl) : 0;
          const range = gl ? levelRanges(metric).find((r) => r.level === gl)?.text : null;
          return (
            <div key={area.id} className="grid gap-3 p-4 md:grid-cols-[1.3fr_1fr_1fr_1fr] md:items-center">
              <div>
                <b>{area.name}</b>
                <div className="text-sm text-muted">{question}</div>
                {area.id === "financial" && financeFrozen && <div className="text-sm text-alert">Frozen until your books reconnect</div>}
              </div>
              <div>
                <div className="text-xs text-muted">You guessed</div>
                <Chip>{gl ? `${range} · ${gl}` : "Not sure"}</Chip>
              </div>
              <div>
                <div className="text-xs text-muted">Your 90-day average</div>
                {v != null ? <Chip tone="ok">{`${fmtValue(metric, v)} · ${ml}`}</Chip> : <Chip tone="wait">Needs more data</Chip>}
              </div>
              <div className={cn("text-sm", diff >= 2 ? "text-alert" : diff <= 0 ? "text-green-dark" : "text-muted")}>
                {gl && v != null ? (diff <= 0 ? "Spot on or better than you thought." : diff === 1 ? "Close: one level below your guess." : `${diff} levels below your guess.`) : ""}
              </div>
            </div>
          );
        })}
      </div>

      {issues.length > 0 && (
        <>
          <H2 className="mt-10">What we can&apos;t measure correctly yet</H2>
          <p className="mt-1 max-w-3xl text-muted">
            To keep an eye on your whole business we need these set up right. Until they are, the numbers they feed are estimates. Most
            shops need at least one of these. You&apos;ll choose how to fix each one in your plan.
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {issues.map((i) => {
              const def = DATA_ISSUES.find((d) => d.type === i.issue_type);
              return (
                <Card key={i.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <b>{def?.title ?? i.issue_type}</b>
                    <Chip tone="warn">Can&apos;t measure yet</Chip>
                  </div>
                  <p className="mt-1 text-sm">
                    {i.evidence} {def && <span className="text-muted">Blocks: {def.blocksLabel}.</span>}
                  </p>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {(stillComing.length > 0 || unscored.length > 0) && (
        <>
          <H2 className="mt-10">Still coming in</H2>
          <ul className="mt-3 space-y-2">
            {stillComing.map((c) => (
              <li key={c.id} className="rounded-control bg-mist p-3 text-sm">
                <b>{findProvider(c.provider)?.name}</b>{" "}
                {c.status === "waiting" ? "· waiting for approval. We'll email you when data arrives." : c.status === "needs_reconnect" ? "· needs reconnecting. Scores that use it are frozen, not lowered." : "· first sync still running."}
              </li>
            ))}
            {unscored.map((a) => {
              const missing = a.missingSources.filter((f) => !feeds.has(f as never));
              return (
                <li key={a.id} className="rounded-control bg-mist p-3 text-sm">
                  <b>{a.name}</b> · not scored yet.{" "}
                  {missing.length ? (
                    <>
                      Connect {missing.map((f) => FEED_LABEL[f as keyof typeof FEED_LABEL] ?? f).join(", ")} on the{" "}
                      <Link href="/onboarding/connect" className="underline underline-offset-2">
                        Connect step
                      </Link>
                      .
                    </>
                  ) : (
                    "Connected; it scores once enough data has come in."
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <StepNav step="found" />
    </>
  );
}
