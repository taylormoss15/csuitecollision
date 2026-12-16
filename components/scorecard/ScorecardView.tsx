import Link from "next/link";
import type { ScorecardModel } from "@/lib/scorecard";
import { LEVELS } from "@/lib/scoring/config";
import type { EarnedWeek } from "@/lib/scoring/engine";
import { Card, Chip, H2 } from "@/components/app/ui";
import { buttonClass } from "@/components/ui/Button";
import { SampleTag } from "@/components/ui/SampleTag";
import { cn } from "@/lib/cn";

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const ROLE: Record<string, string> = { owner: "Owner", manager: "Manager", estimator: "Estimators", parts: "Parts", frontdesk: "Front desk", tech: "Techs", marketing: "Marketing" };
const STATUS: Record<EarnedWeek["status"], { text: string; tone: "ok" | "bad" | "warn" | "wait" }> = {
  steady: { text: "Steady", tone: "wait" },
  at_risk: { text: "At risk", tone: "warn" },
  promoted: { text: "Just earned", tone: "ok" },
  demoted: { text: "Dropped a level", tone: "bad" },
  gated: { text: "Held by a safety gate", tone: "bad" },
};

/**
 * The owner scorecard: earned level + score + pulse, gate and provisional
 * banners, the leak list in dollars, eight area tiles with the next target,
 * and the weekly trend with the earned level stepped under it (BRIEF.md screen 2).
 */
export function ScorecardView({
  m,
  paid,
  connectHref,
  upgradeHref,
}: {
  m: ScorecardModel;
  /** Free plan sees the top leak only. */
  paid: boolean;
  connectHref?: string;
  upgradeHref?: string;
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
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-dark">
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
            <span>{Math.round(r.coverage * 100)}% of the scorecard measured</span>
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
          <span className="text-sm text-muted">About {money(m.leakTotal)} a month · estimates</span>
        </div>
        {showLeaks.length === 0 ? (
          <p className="mt-3 text-muted">No leaks to show yet. They appear once estimating and repair orders are scored.</p>
        ) : (
          <ol className="mt-4 space-y-2">
            {showLeaks.map((l, i) => {
              const hidden = i > 0 && !paid;
              return (
                <li
                  key={l.id}
                  aria-hidden={hidden || undefined}
                  className={cn("relative overflow-hidden rounded-control bg-mist px-3 py-3", hidden && "select-none blur-[5px]")}
                >
                  <span className="absolute inset-y-0 left-0 bg-green-soft" style={{ width: `${(l.monthly / showLeaks[0].monthly) * 100}%` }} aria-hidden="true" />
                  <span className="relative flex flex-wrap justify-between gap-2">
                    <span>
                      <span className="tabular mr-2 text-muted">{i + 1}</span>
                      {l.name} <span className="text-sm text-muted">· {l.ownerLabel}</span>
                    </span>
                    <span className="tabular font-medium">{money(l.monthly)}/mo</span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        {!paid && m.leaks.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-control bg-ink p-4 text-white on-ink">
            <span>See every leak, who owns it, and the plan to fix it.</span>
            {upgradeHref && (
              <Link href={upgradeHref} className={buttonClass({ variant: "green" })}>
                Start your free month
              </Link>
            )}
          </div>
        )}
      </Card>

      <section>
        <H2>Your eight areas</H2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {m.areas.map(({ area, next, metrics }) => (
            <Card key={area.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <b>{area.name}</b>
                  <div className="text-sm text-muted">
                    {area.weight}% of your score · {Math.round(area.coverage * 100)}% measured
                  </div>
                </div>
                <div className="text-right">
                  <div className="tabular text-2xl font-medium">{area.score ?? "–"}</div>
                  {area.level ? <Chip tone="ok">{area.level.name}</Chip> : <Chip tone="wait">Not scored</Chip>}
                </div>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-mist" aria-hidden="true">
                <div className="h-full rounded-full bg-green" style={{ width: `${area.score ?? 0}%` }} />
              </div>
              {next && <p className="mt-3 text-sm">Next: {next}</p>}
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer py-1 text-muted">
                  {metrics.length} numbers in this area
                </summary>
                <ul className="mt-2 divide-y divide-line">
                  {metrics.map((x) => (
                    <li key={x.id} className="py-2">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span>{x.name}</span>
                        {x.value ? (
                          <span className="tabular font-medium">
                            {x.value} · {x.level}
                          </span>
                        ) : (
                          <span className="text-muted">{x.missing}</span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-muted">
                        Owner: {ROLE[x.owner] ?? x.owner} · {x.thresholds}
                      </div>
                    </li>
                  ))}
                </ul>
              </details>
            </Card>
          ))}
        </div>
      </section>

      <Card>
        <H2>Week by week</H2>
        {m.weekly.length >= 2 ? (
          <>
            <p className="mt-1 text-sm text-muted">
              The line is your weekly score. The step under it is your earned level: it takes 2 weeks above a line to earn a level and 4 weeks well below
              it to lose one, so one slow week never costs you a level.
            </p>
            <Trend weeks={m.weekly} />
          </>
        ) : (
          <p className="mt-1 text-muted">Your weekly trend starts after the second weekly check. The first one runs this Sunday night.</p>
        )}
      </Card>
    </div>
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

function Trend({ weeks }: { weeks: EarnedWeek[] }) {
  const W = 960;
  const H = 260;
  const pad = { l: 8, r: 110, t: 12, b: 28 };
  const scores = weeks.map((w) => w.score);
  const levelMin = (n: string) => LEVELS.find((l) => l.name === n)!.min;
  const lo = Math.max(0, Math.floor((Math.min(...scores, ...weeks.map((w) => levelMin(w.earned))) - 4) / 5) * 5);
  const hi = Math.min(100, Math.ceil((Math.max(...scores) + 4) / 5) * 5);
  const x = (i: number) => pad.l + (i / (weeks.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const lines = LEVELS.filter((l) => l.min > lo && l.min < hi);
  const path = weeks.map((w, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(w.score).toFixed(1)}`).join("");
  const steps = weeks
    .map((w, i) => {
      const yy = y(levelMin(w.earned)).toFixed(1);
      return i ? `H${x(i).toFixed(1)}V${yy}` : `M${x(0).toFixed(1)},${yy}`;
    })
    .join("") + `H${x(weeks.length - 1)}`;
  const marks = weeks.map((w, i) => ({ w, i })).filter(({ w }) => w.status !== "steady");
  return (
    <figure className="mt-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Weekly score from ${scores[0]} to ${scores.at(-1)}; earned level ${weeks.at(-1)!.earned}`}>
        {lines.map((l) => (
          <g key={l.name}>
            <line x1={pad.l} x2={W - pad.r} y1={y(l.min)} y2={y(l.min)} stroke="var(--color-line-strong)" strokeDasharray="3 4" />
            <text x={W - pad.r + 6} y={y(l.min) + 4} fontSize="12" fill="var(--color-muted)">
              {l.name} {l.min}
            </text>
          </g>
        ))}
        <path d={steps} fill="none" stroke="var(--color-green-dark)" strokeWidth="3" opacity="0.35" />
        <path d={path} fill="none" stroke="var(--color-ink)" strokeWidth="2.5" strokeLinejoin="round" />
        {marks.map(({ w, i }) => (
          <circle key={i} cx={x(i)} cy={y(w.score)} r="5" fill={w.status === "promoted" ? "var(--color-green)" : w.status === "at_risk" ? "#e0a100" : "var(--color-alert)"} stroke="var(--color-ink)" />
        ))}
        <text x={pad.l} y={H - 6} fontSize="12" fill="var(--color-muted)">
          {weeks.length} weeks ago
        </text>
        <text x={W - pad.r} y={H - 6} fontSize="12" fill="var(--color-muted)" textAnchor="end">
          This week
        </text>
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-sm text-muted">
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
