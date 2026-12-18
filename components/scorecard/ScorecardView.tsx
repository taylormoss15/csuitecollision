import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ChartEvent, ScorecardModel, Step } from "@/lib/scorecard";
import { LEVELS, RULES } from "@/lib/scoring/config";
import type { EarnedWeek } from "@/lib/scoring/engine";
import { Card, Chip, H2 } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { SampleTag } from "@/components/ui/SampleTag";
import { InfoTip } from "./InfoTip";
import { cn } from "@/lib/cn";

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const shortMoney = (n: number) => (n >= 1000 ? `$${(Math.round(n / 100) / 10).toLocaleString("en-US")}k` : money(n));
const ROLE: Record<string, string> = { owner: "Owner", manager: "Manager", estimator: "Estimators", parts: "Parts", frontdesk: "Front desk", tech: "Techs", marketing: "Marketing" };
const STATUS: Record<EarnedWeek["status"], { text: string; tone: "ok" | "bad" | "warn" | "wait" }> = {
  steady: { text: "Steady", tone: "wait" },
  at_risk: { text: "At risk", tone: "warn" },
  promoted: { text: "Just earned", tone: "ok" },
  demoted: { text: "Dropped a level", tone: "bad" },
  gated: { text: "Held by a safety gate", tone: "bad" },
};
const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

const WEIGHT_TIP =
  "How much this area counts toward your overall score. The eight areas add up to 100%, so an area at 20% moves your score twice as much as one at 10%.";
const MEASURED_TIP = `How much of this area we can measure from the systems you've connected. Under ${Math.round(
  RULES.areaMinCoverage * 100,
)}% the area isn't scored yet. Connecting more systems raises it.`;

/**
 * The owner scorecard: earned level + score + pulse, gate and provisional
 * banners, the leak list in dollars with step-by-step targets, "Metrics that
 * matter" (summary card + expanding list of the eight areas) and the weekly
 * overall score on a 0–100 scale with shop events (BRIEF.md screen 2).
 */
export function ScorecardView({
  m,
  paid,
  connectHref,
  upgradeHref,
  eventForm,
  removeEventAction,
}: {
  m: ScorecardModel;
  /** Free plan sees the top leak only. */
  paid: boolean;
  connectHref?: string;
  upgradeHref?: string;
  /** Form to log a shop event, shown under the chart (real scorecard only). */
  eventForm?: ReactNode;
  removeEventAction?: (fd: FormData) => Promise<void>;
}) {
  const r = m.result;
  const showLeaks = m.leaks.slice(0, 5);
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-title font-medium">{m.name}</h1>
          {m.city && <p className="text-muted">{m.city}</p>}
        </div>
        {m.sample && <SampleTag />}
      </header>

      <section className="grid gap-4 rounded-card bg-ink p-5 text-white on-ink md:grid-cols-[auto_1fr] md:items-center md:gap-8 md:p-7">
        <div>
          <div className="text-sm text-muted-dark">Overall score</div>
          <div className="tabular text-[4.5rem] font-medium leading-none tracking-[-0.04em]">{r.overall ?? "–"}</div>
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {r.level && <span className="rounded-full bg-green px-3 py-1 font-medium text-ink">{m.earned?.earned ?? r.level.name}</span>}
            {m.earned && <Chip tone={STATUS[m.earned.status].tone}>{STATUS[m.earned.status].text}</Chip>}
            {r.provisional && <Chip tone="warn">Provisional</Chip>}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-muted-dark">
            {m.pulse ? (
              <span className={cn(m.pulse.warn && "text-[#ffb59c]")}>
                Pulse: {m.pulse.trend === "up" ? "▲" : m.pulse.trend === "down" ? "▼" : "▶"} {m.pulse.delta > 0 ? "+" : ""}
                {m.pulse.delta} pts in 30 days{m.pulse.warn ? " · falling fast" : ""}
              </span>
            ) : (
              <span>Pulse starts once we have 30 days of history</span>
            )}
            {m.toNext && (
              <span>
                {m.toNext.points} points to {m.toNext.level}
              </span>
            )}
            <span className="inline-flex items-center">
              {Math.round(r.coverage * 100)}% of the scorecard measured
              <InfoTip id="tip-overall-measured" term="% of the scorecard measured" align="right">
                How much of the full scorecard we can measure from your connected systems. Your ranking is official at{" "}
                {Math.round(RULES.overallMinCoverageForFinal * 100)}%; below that it shows as provisional.
              </InfoTip>
            </span>
          </div>
          <LevelLadder score={r.overall} />
        </div>
      </section>

      {r.gatesApplied.length > 0 && (
        <div role="status" className="rounded-card border border-alert/40 bg-[#fbe9e3] p-4">
          <b className="text-alert">Capped at {r.level?.name}.</b> {r.gatesApplied.join(". ")}. Safety gates apply right away, with no grace period. Your
          score alone would be {r.ungatedLevel?.name}.
        </div>
      )}
      {r.provisional && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-[#fff4d6] p-4">
          <span>
            <b>Provisional ranking.</b> We can measure {Math.round(r.coverage * 100)}% of your scorecard; it&apos;s official at 70%.
            {m.missingFeeds.length > 0 && ` Connect ${m.missingFeeds.slice(0, 3).join(", ")} to score the rest.`}
          </span>
          {connectHref && (
            <Link href={connectHref} className={buttonClass({ variant: "primary" })}>
              Connect systems
            </Link>
          )}
        </div>
      )}

      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <H2>Where the money is leaking</H2>
          <span className="text-sm text-muted">Up to {money(m.leakTotal)} a month · estimates</span>
        </div>
        {showLeaks.length === 0 ? (
          <p className="mt-3 text-muted">No leaks to show yet. They appear once estimating and repair orders are scored.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted">
              You don&apos;t have to reach Elite to get paid. Each step shows the number to hit and what it&apos;s worth a month compared with today.
            </p>
            <ol className="mt-4 space-y-3">
              {showLeaks.map((l, i) => {
                const hidden = i > 0 && !paid;
                return (
                  <li
                    key={l.id}
                    aria-hidden={hidden || undefined}
                    className={cn("rounded-control border border-line p-3", hidden && "select-none blur-[5px]")}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <span>
                        <span className="tabular mr-2 text-muted">{i + 1}</span>
                        <b className="font-medium">{l.name}</b> <span className="text-sm text-muted">· {l.ownerLabel}</span>
                      </span>
                      <span className="tabular text-sm text-muted">
                        up to <b className="text-base font-medium text-ink">{money(l.monthly)}/mo</b>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-mist" aria-hidden="true">
                      <div className="h-full rounded-full bg-green" style={{ width: `${(l.monthly / showLeaks[0].monthly) * 100}%` }} />
                    </div>
                    <p className="mt-2 text-sm">
                      {l.metricName} is <b className="tabular font-medium">{l.current}</b> today. Take it to:
                    </p>
                    <StepChips steps={l.steps} />
                  </li>
                );
              })}
            </ol>
          </>
        )}
        {m.monthlySales != null && showLeaks.length > 0 && (
          <p className="mt-3 text-xs text-muted">
            Based on about {shortMoney(m.monthlySales)} a month in sales. Dollars are estimates from the leak model, not a promise.
          </p>
        )}
        {!paid && m.leaks.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-control bg-ink p-4 text-white on-ink">
            <span>See every leak, who owns it, and the plan to fix it.</span>
            {upgradeHref && (
              <Link href={upgradeHref} className={buttonClass({ variant: "green" })}>
                Start your free trial
              </Link>
            )}
          </div>
        )}
      </Card>

      <MetricsThatMatter m={m} />

      <Card>
        <H2>Overall score, week by week</H2>
        <p className="mt-1 text-sm text-muted">
          Your whole-shop score (all eight areas together), on the full 0–100 scale. The green step under it is your earned level: it takes 2 weeks
          above a line to earn a level and 4 weeks well below it to lose one, so one slow week never costs you a level.
        </p>
        {m.weekly.length >= 2 ? (
          <Trend weeks={m.weekly} dates={m.weekDates} events={m.events} />
        ) : (
          <p className="mt-3 text-muted">Your weekly trend starts after the second weekly check. The first one runs this Sunday night.</p>
        )}
        <EventList events={m.events} removeAction={removeEventAction} />
        {eventForm}
      </Card>
    </div>
  );
}

/** "25% Established +$1.6k/mo" chips, next level first. Long ladders show the next three and the top. */
function StepChips({ steps }: { steps: Step[] }) {
  if (!steps.length) return <p className="mt-1 text-sm text-muted">Already at the top level.</p>;
  const shown = steps.length > 4 ? [...steps.slice(0, 3), steps.at(-1)!] : steps;
  return (
    <ol className="mt-1.5 flex flex-wrap gap-2">
      {shown.map((s, i) => (
        <li key={s.level} className="flex items-center gap-2">
          {i === 3 && steps.length > 4 && <span className="text-muted" aria-hidden="true">…</span>}
          <span className="inline-flex flex-wrap items-baseline gap-x-1.5 rounded-control bg-mist px-2.5 py-1.5 text-sm">
            <b className="tabular font-medium">{s.to}</b>
            <span className="text-muted">{s.level}</span>
            {s.monthly != null && <span className="tabular font-medium text-green-dark">+{money(s.monthly)}/mo</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function MetricsThatMatter({ m }: { m: ScorecardModel }) {
  const { strongest, weakest, bestMove } = m.summary;
  return (
    <section aria-labelledby="mtm">
      <H2 id="mtm">Metrics that matter</H2>
      <p className="mt-1 text-sm text-muted">Eight areas, 32 numbers. Open an area to see each number, who owns it, and what the next level is worth.</p>

      <Card className="mt-3 grid gap-4 sm:grid-cols-3">
        <div>
          <div className="text-sm text-muted">Strongest area</div>
          {strongest ? (
            <>
              <div className="mt-1 font-medium">{strongest.name}</div>
              <div className="tabular text-sm">
                {strongest.score} · {strongest.level?.name}
              </div>
            </>
          ) : (
            <div className="mt-1 text-muted">Not scored yet</div>
          )}
        </div>
        <div>
          <div className="text-sm text-muted">Needs the most work</div>
          {weakest ? (
            <>
              <div className="mt-1 font-medium">{weakest.name}</div>
              <div className="tabular text-sm">
                {weakest.score} · {weakest.level?.name}
              </div>
            </>
          ) : (
            <div className="mt-1 text-muted">Not scored yet</div>
          )}
        </div>
        <div>
          <div className="text-sm text-muted">Best next move</div>
          {bestMove ? (
            <>
              <div className="mt-1 font-medium">
                {bestMove.metricName}: {bestMove.from} → {bestMove.step.to}
              </div>
              <div className="text-sm">
                Reaches {bestMove.step.level}
                {bestMove.step.monthly != null && (
                  <>
                    {" · "}
                    <b className="tabular font-medium text-green-dark">+{money(bestMove.step.monthly)}/mo</b>
                  </>
                )}
                <span className="text-muted"> · {ROLE[bestMove.owner] ?? bestMove.owner}</span>
              </div>
            </>
          ) : (
            <div className="mt-1 text-muted">Shows once numbers are scored</div>
          )}
        </div>
      </Card>

      <div className="mt-3 rounded-card border border-line">
        <div className="grid grid-cols-[1fr_3.75rem_4.5rem_4.75rem] items-center gap-2 border-b border-line px-3 py-2 text-xs font-medium text-muted sm:grid-cols-[1fr_7rem_7rem_9rem] sm:px-4">
          <span>Area</span>
          <span className="inline-flex items-center justify-end text-right">
            <span>
              <span className="sm:hidden">Of score</span>
              <span className="hidden sm:inline">% of your score</span>
            </span>
            <InfoTip id="tip-weight" term="% of your score" align="right">
              {WEIGHT_TIP}
            </InfoTip>
          </span>
          <span className="inline-flex items-center justify-end text-right">
            <span>
              <span className="sm:hidden">Measured</span>
              <span className="hidden sm:inline">% measured</span>
            </span>
            <InfoTip id="tip-measured" term="% measured" align="right">
              {MEASURED_TIP}
            </InfoTip>
          </span>
          <span className="text-right">Score</span>
        </div>
        <ul className="divide-y divide-line">
          {m.areas.map(({ area, next, metrics }) => (
            <li key={area.id}>
              <details className="group">
                <summary className="grid cursor-pointer list-none grid-cols-[1fr_3.75rem_4.5rem_4.75rem] items-center gap-2 px-3 py-3 hover:bg-mist sm:grid-cols-[1fr_7rem_7rem_9rem] sm:px-4 [&::-webkit-details-marker]:hidden">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <ChevronRight className="size-4 shrink-0 text-muted transition-transform group-open:rotate-90" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="font-medium">{area.name}</span>
                      <span className="mt-1 block h-1 max-w-48 overflow-hidden rounded-full bg-mist" aria-hidden="true">
                        <span className="block h-full rounded-full bg-green" style={{ width: `${area.score ?? 0}%` }} />
                      </span>
                    </span>
                  </span>
                  <span className="tabular text-right">{area.weight}%</span>
                  <span className={cn("tabular text-right", area.coverage < RULES.areaMinCoverage && "text-alert")}>{Math.round(area.coverage * 100)}%</span>
                  <span className="text-right">
                    <span className="tabular block font-medium sm:inline">{area.score ?? "–"}</span>{" "}
                    <span className="block text-xs text-muted sm:inline sm:text-sm">{area.level?.name ?? "Not scored"}</span>
                  </span>
                </summary>
                <div className="border-t border-line bg-mist/50 px-3 pb-3 pt-2 sm:px-4">
                  {next && <p className="py-1 text-sm">Next for this area: {next}</p>}
                  <ul className="divide-y divide-line">
                    {metrics.map((x) => (
                      <li key={x.id} className="grid gap-x-4 gap-y-1 py-2.5 sm:grid-cols-[1fr_10rem_1.4fr]">
                        <div>
                          <div>{x.name}</div>
                          <div className="text-xs text-muted">Owner: {ROLE[x.owner] ?? x.owner}</div>
                        </div>
                        <div className="text-sm">
                          {x.value ? (
                            <span className="tabular">
                              <b className="font-medium">{x.value}</b> · {x.level}
                            </span>
                          ) : (
                            <span className="text-muted">{x.missing}</span>
                          )}
                        </div>
                        <div className="text-sm">
                          {x.value && x.steps[0] ? (
                            <span>
                              Next: <b className="tabular font-medium">{x.steps[0].to}</b> for {x.steps[0].level}
                              {x.steps[0].monthly != null && <b className="tabular font-medium text-green-dark"> · +{money(x.steps[0].monthly)}/mo</b>}
                            </span>
                          ) : x.value ? (
                            <span className="text-muted">At the top level</span>
                          ) : null}
                        </div>
                        <div className="text-xs text-muted sm:col-span-3">{x.thresholds}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function LevelLadder({ score }: { score: number | null }) {
  const asc = [...LEVELS].reverse();
  return (
    <div>
      <div className="relative flex h-2 overflow-hidden rounded-full bg-ink-3" aria-hidden="true">
        <div className="h-full bg-green" style={{ width: `${score ?? 0}%` }} />
      </div>
      <div className="mt-1 hidden justify-between text-[0.6875rem] text-muted-dark sm:flex">
        {asc.map((l) => (
          <span key={l.name}>{l.name}</span>
        ))}
      </div>
    </div>
  );
}

const TONE_BADGE: Record<ChartEvent["tone"], string> = {
  good: "bg-green text-ink",
  bad: "bg-alert text-white",
  neutral: "bg-ink text-white",
};

/** Weekly overall score on a fixed 0–100 scale, with level lines, the earned-level step and numbered shop events. */
function Trend({ weeks, dates, events }: { weeks: EarnedWeek[]; dates: string[]; events: ChartEvent[] }) {
  const n = weeks.length;
  const x = (i: number) => (i / (n - 1)) * 100;
  const y = (v: number) => 100 - v;
  const levelMin = (name: string) => LEVELS.find((l) => l.name === name)!.min;
  const line = weeks.map((w, i) => `${i ? "L" : "M"}${x(i)},${y(w.score)}`).join("");
  const area = `${line}L100,100L0,100Z`;
  const steps = weeks.map((w, i) => (i ? `H${x(i)}V${y(levelMin(w.earned))}` : `M0,${y(levelMin(w.earned))}`)).join("") + "H100";
  const marks = weeks.map((w, i) => ({ w, i })).filter(({ w }) => w.status !== "steady");
  const first = weeks[0].score;
  const last = weeks.at(-1)!.score;
  return (
    <figure className="mt-5">
      <div className="relative h-64 pr-24 sm:h-80" role="img" aria-label={`Overall score from ${first} to ${last} over ${n} weeks, on a 0 to 100 scale; earned level ${weeks.at(-1)!.earned}. ${events.length} events marked.`}>
        <div className="absolute inset-y-0 left-0 right-24 border-b border-l border-line-strong">
          {[100, ...LEVELS.map((l) => l.min)].map((v) => (
            <div key={v} className="absolute inset-x-0 border-t border-dashed border-line-strong" style={{ top: `${y(v)}%` }} aria-hidden="true" />
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            <path d={area} fill="var(--color-green-soft)" opacity="0.8" />
            <path d={steps} fill="none" stroke="var(--color-green-dark)" strokeWidth="4" opacity="0.4" vectorEffect="non-scaling-stroke" />
            <path d={line} fill="none" stroke="var(--color-ink)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {events.map((e, k) => (
            <div key={`${e.on}-${k}`} className="absolute inset-y-0 w-0 border-l-2 border-dotted border-ink/50" style={{ left: `${x(e.at)}%` }} aria-hidden="true">
              <span
                title={`${day(e.on)}: ${e.label}${e.note ? `, ${e.note}` : ""}`}
                className={cn("absolute -top-3 left-0 inline-flex size-6 -translate-x-1/2 items-center justify-center rounded-full text-xs font-medium ring-2 ring-white", TONE_BADGE[e.tone])}
              >
                {k + 1}
              </span>
            </div>
          ))}
          {marks.map(({ w, i }) => (
            <span
              key={i}
              aria-hidden="true"
              className={cn(
                "absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-ink",
                w.status === "promoted" ? "bg-green" : w.status === "at_risk" ? "bg-[#e0a100]" : "bg-alert",
              )}
              style={{ left: `${x(i)}%`, top: `${y(w.score)}%` }}
            />
          ))}
        </div>
        <div className="absolute inset-y-0 right-0 w-24" aria-hidden="true">
          {LEVELS.map((l, i) => {
            const top = i ? LEVELS[i - 1].min : 100;
            return (
              <span key={l.name} className="absolute left-2 -translate-y-1/2 whitespace-nowrap text-[0.6875rem] leading-none text-muted" style={{ top: `${y((top + l.min) / 2)}%` }}>
                {l.name}
              </span>
            );
          })}
        </div>
      </div>
      <div className="mr-24 mt-1 flex justify-between text-xs text-muted">
        <span>{day(dates[0])}</span>
        <span>This week</span>
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span>
          <span className="mr-1 inline-block h-0.5 w-4 bg-ink align-middle" /> Weekly score
        </span>
        <span>
          <span className="mr-1 inline-block h-1 w-4 bg-green-dark/40 align-middle" /> Earned level
        </span>
        <span>
          <span className="mr-1 inline-block size-2.5 rounded-full bg-[#e0a100] align-middle" /> At risk
        </span>
        <span>
          <span className="mr-1 inline-block size-2.5 rounded-full bg-green align-middle" /> Level earned
        </span>
        {weeks.some((w) => w.status === "gated" || w.status === "demoted") && (
          <span>
            <span className="mr-1 inline-block size-2.5 rounded-full bg-alert align-middle" /> Held by a safety gate or dropped
          </span>
        )}
      </figcaption>
    </figure>
  );
}

function EventList({ events, removeAction }: { events: ChartEvent[]; removeAction?: (fd: FormData) => Promise<void> }) {
  if (!events.length) return null;
  return (
    <div className="mt-4">
      <h3 className="text-sm font-medium">What happened</h3>
      <ol className="mt-2 space-y-2">
        {events.map((e, k) => (
          <li key={`${e.on}-${k}`} className="flex items-start gap-3 text-sm">
            <span className={cn("inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium", TONE_BADGE[e.tone])}>{k + 1}</span>
            <span className="min-w-0 flex-1 pt-0.5">
              <span className="text-muted">{day(e.on)}</span> · <b className="font-medium">{e.label}</b>
              {e.note && <span className="text-muted"> · {e.note}</span>}
            </span>
            {removeAction && e.id && (
              <form action={removeAction}>
                <input type="hidden" name="id" value={e.id} />
                <button type="submit" className="text-sm text-muted underline hover:text-ink">
                  Remove
                </button>
              </form>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
