import { LogoMark } from "@/components/brand/Logo";
import { SampleTag } from "@/components/ui/SampleTag";
import { LEVELS } from "@/lib/scoring/config";
import { cn } from "@/lib/cn";
import type { TvBoard } from "@/lib/tv/service";
import { TvLive } from "./TvLive";

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const fmtDue = (iso: string | null) =>
  iso ? new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) : null;

const card = "rounded-[clamp(calc(10*var(--m)),calc(1*var(--u)),20px)] bg-ink-2 p-[clamp(calc(12*var(--m)),calc(1.3*var(--u)),26px)]";
const h2 = "mb-[clamp(calc(6*var(--m)),calc(0.7*var(--u)),12px)] text-[clamp(calc(15*var(--m)),calc(1.2*var(--u)),23px)] font-semibold text-muted-dark";
const amber = "text-[#ffc857]";

/**
 * Full-screen shop-floor scoreboard: big type on a dark background, readable
 * from across the shop. Read-only; the numbers come from lib/tv/service.ts.
 */
export function Scoreboard({ b }: { b: TvBoard }) {
  const p = b.production;
  return (
    <div
      className="[--m:1px] [--u:min(1vw,1.55vh)] tv-wide:[--m:0.5px] grid min-h-dvh grid-rows-[auto_1fr_auto] gap-[clamp(calc(8*var(--m)),calc(1*var(--u)),18px)] bg-ink p-[clamp(calc(12*var(--m)),calc(1.6*var(--u)),30px)] text-[#f3f5f1] on-ink"
    >
      <header className="flex flex-wrap items-center gap-x-[clamp(calc(10*var(--m)),calc(2*var(--u)),32px)] gap-y-2">
        <span className="inline-flex items-center gap-2 text-[clamp(calc(18*var(--m)),calc(1.8*var(--u)),32px)] font-extrabold tracking-[-0.03em]">
          <LogoMark className="size-[1.2em]" inverted />
          csuite
        </span>
        <h1 className="text-[clamp(calc(20*var(--m)),calc(2.4*var(--u)),44px)] font-bold tracking-[-0.03em]">{b.shopName}</h1>
        {p.sample && <SampleTag onInk label="Sample data until the management system is connected" className="text-[clamp(calc(11*var(--m)),calc(0.8*var(--u)),15px)]" />}
        <TvLive className="ml-auto text-[clamp(calc(18*var(--m)),calc(2*var(--u)),36px)] font-semibold tabular-nums" />
      </header>

      <main id="main" className="grid gap-[clamp(calc(10*var(--m)),calc(1.4*var(--u)),24px)] tv-wide:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
        <ScoreCard b={b} />

        <section className={card} aria-label="Production this month">
          <h2 className={h2}>{p.monthName} production</h2>
          {p.target != null ? (
            <>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-[clamp(calc(40*var(--m)),calc(4.2*var(--u)),80px)] font-extrabold leading-none tracking-[-0.05em] text-green tabular-nums">{money(p.delivered)}</span>
                <span className="text-[clamp(calc(16*var(--m)),calc(1.5*var(--u)),28px)] text-muted-dark">
                  of <b className="text-[#f3f5f1]">{money(p.target)}</b> target
                </span>
              </div>
              <div className="relative mt-[clamp(calc(8*var(--m)),calc(1*var(--u)),16px)] h-[clamp(calc(18*var(--m)),calc(2*var(--u)),36px)] rounded-full bg-ink-3" aria-hidden="true">
                <i className="absolute inset-y-0 left-0 rounded-full bg-green" style={{ width: `${Math.min(100, (p.delivered / p.target) * 100)}%` }} />
                {p.workDays > 0 && <s className="absolute -inset-y-1.5 w-1 rounded-sm bg-[#f3f5f1]" style={{ left: `${(p.workDay / p.workDays) * 100}%` }} />}
              </div>
              <div className="mt-2 flex flex-wrap justify-between gap-x-3 text-[clamp(calc(12*var(--m)),calc(1*var(--u)),18px)] text-muted-dark">
                <span>
                  {p.deliveredCars}
                  {p.carsTarget ? ` of ${p.carsTarget}` : ""} cars delivered
                </span>
                <span>
                  Day {p.workDay} of {p.workDays} work days · the white line is where we should be today
                </span>
              </div>
              {p.pace != null && p.gap != null && (
                <p className="mt-[clamp(calc(8*var(--m)),calc(1*var(--u)),16px)] text-[clamp(calc(16*var(--m)),calc(1.5*var(--u)),28px)] font-bold">
                  On pace for {money(p.pace)}.{" "}
                  {p.gap > 0 ? (
                    <>
                      <em className={cn("not-italic", amber)}>{money(p.gap)} short</em> unless these cars go.
                    </>
                  ) : (
                    <>We&apos;ll beat it by {money(-p.gap)}.</>
                  )}
                </p>
              )}
            </>
          ) : (
            <p className="text-[clamp(calc(16*var(--m)),calc(1.5*var(--u)),28px)]">
              <b className="text-green">{money(p.delivered)}</b> delivered so far. Set a monthly target to see the pace.
            </p>
          )}

          <h2 className={cn(h2, "mt-[clamp(calc(10*var(--m)),calc(1.2*var(--u)),22px)]")}>{p.gap != null && p.gap > 0 ? "Cars that close the gap" : "Next cars out the door"}</h2>
          {p.cars.length ? (
            <>
              <ul>
                {p.cars.map((c, i) => (
                  <li
                    key={i}
                    className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-ink-3 py-[clamp(calc(4*var(--m)),calc(0.4*var(--u)),8px)] text-[clamp(calc(14*var(--m)),calc(1*var(--u)),20px)]"
                  >
                    <b className="font-bold">{c.vehicle}</b>
                    <span className={cn("truncate text-[clamp(calc(12*var(--m)),calc(0.85*var(--u)),16px)]", c.blocked ? amber : "text-muted-dark")}>
                      {c.status}
                      {c.dueOn && ` · due ${fmtDue(c.dueOn)}`}
                    </span>
                    <span className="tabular-nums">{money(c.value)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between pt-2 text-[clamp(calc(14*var(--m)),calc(1.2*var(--u)),22px)] font-bold text-green">
                <span>{p.cars.length} cars</span>
                <span className="tabular-nums">{money(p.carsTotal)}</span>
              </div>
            </>
          ) : (
            <p className="text-muted-dark">No open cars due this month.</p>
          )}
        </section>

        <section className={card} aria-label="Today and wins">
          <h2 className={h2}>Today</h2>
          <div className="grid grid-cols-2 gap-[clamp(calc(8*var(--m)),calc(1*var(--u)),16px)]">
            {b.today.map((t) => (
              <div key={t.label} className="rounded-xl bg-ink p-[clamp(calc(10*var(--m)),calc(1*var(--u)),18px)]">
                <b className={cn("block text-[clamp(calc(22*var(--m)),calc(2.2*var(--u)),42px)] tracking-[-0.03em] tabular-nums", t.hit === true && "text-green", t.hit === false && amber)}>
                  {t.value}
                </b>
                <span className="text-[clamp(calc(12*var(--m)),calc(0.95*var(--u)),17px)] text-muted-dark">
                  {t.label}
                  {t.sample && !p.sample && " (sample)"}
                </span>
              </div>
            ))}
          </div>
          <h2 className={cn(h2, "mt-[clamp(calc(10*var(--m)),calc(1.2*var(--u)),22px)]")}>Wins this week</h2>
          <ul className="grid gap-[clamp(calc(8*var(--m)),calc(0.9*var(--u)),14px)]">
            {b.wins.map((w, i) => (
              <li key={i} className="rounded-xl border-l-[6px] border-green bg-ink p-[clamp(calc(8*var(--m)),calc(0.8*var(--u)),14px)] text-[clamp(calc(14*var(--m)),calc(1.1*var(--u)),21px)] font-semibold">
                {w.text}
                <span className="mt-1 block text-[clamp(calc(12*var(--m)),calc(0.9*var(--u)),16px)] font-normal text-muted-dark">
                  {w.by}
                  {w.sample && " · sample"}
                </span>
              </li>
            ))}
          </ul>
          {b.wonBack > 0 && (
            <p className="mt-[clamp(calc(10*var(--m)),calc(1*var(--u)),18px)] text-[clamp(calc(14*var(--m)),calc(1.2*var(--u)),22px)] text-muted-dark">
              <b className="text-green">{money(b.wonBack)} a month</b> won back from targets we&apos;ve hit
            </p>
          )}
        </section>
      </main>

      <footer className="flex flex-wrap justify-between gap-3 text-[clamp(calc(12*var(--m)),calc(1*var(--u)),18px)] text-muted-dark">
        <span>Updates every 15 minutes · Levels are checked weekly</span>
        <span>
          Next level check: <b className="text-[#f3f5f1]">Monday 7:00 AM</b>
        </span>
      </footer>
    </div>
  );
}

function ScoreCard({ b }: { b: TvBoard }) {
  const asc = [...LEVELS].reverse();
  const s = b.overall;
  return (
    <section className={cn(card, "grid content-between gap-[clamp(calc(10*var(--m)),calc(1.2*var(--u)),20px)]")} aria-label="Shop score">
      <div>
        <h2 className={h2}>Our shop score</h2>
        <div className="flex flex-wrap items-end gap-[clamp(calc(10*var(--m)),calc(1.2*var(--u)),24px)]">
          <span className="text-[clamp(calc(64*var(--m)),calc(7*var(--u)),140px)] font-extrabold leading-[0.85] tracking-[-0.06em] tabular-nums">{s ?? "–"}</span>
          {b.level && <span className="rounded-xl bg-green px-[0.5em] py-[0.2em] text-[clamp(calc(18*var(--m)),calc(1.6*var(--u)),32px)] font-extrabold text-ink">{b.level}</span>}
        </div>
        {b.pulse != null && (
          <p className={cn("mt-2 text-[clamp(calc(14*var(--m)),calc(1.2*var(--u)),24px)] font-semibold", b.pulse >= 0 ? "text-green" : amber)}>
            {b.pulse >= 0 ? `▲ ${b.pulse} pts in the last 30 days` : `▼ ${Math.abs(b.pulse)} pts in the last 30 days. We've got this.`}
          </p>
        )}
        {b.provisional && <p className="mt-1 text-[clamp(calc(12*var(--m)),calc(1*var(--u)),18px)] text-muted-dark">Provisional until more of the shop is connected</p>}
      </div>
      {s != null && (
        <div>
          <p className="text-[clamp(calc(16*var(--m)),calc(1.5*var(--u)),28px)] font-bold tracking-[-0.02em]">
            {b.toNext ? (
              <>
                <b className="text-green">{b.toNext.points} points</b> to {b.toNext.level}. Let&apos;s go.
              </>
            ) : b.gates.length ? (
              "Held at this level by a safety check. Fix it and we move up."
            ) : (
              "Top of the ladder. Keep it here."
            )}
          </p>
          <div className="mt-1.5 grid grid-cols-8 gap-1" aria-hidden="true">
            {asc.map((l, i) => {
              const top = asc[i + 1]?.min ?? 100;
              const fill = s >= top ? 100 : s > l.min ? ((s - l.min) / (top - l.min)) * 100 : 0;
              return (
                <div
                  key={l.name}
                  className="h-[clamp(calc(10*var(--m)),calc(1.2*var(--u)),20px)] rounded"
                  style={{ background: `linear-gradient(90deg, var(--color-green) ${fill}%, var(--color-ink-3) ${fill}%)` }}
                />
              );
            })}
          </div>
          <div className="mt-1 grid grid-cols-8 gap-1 text-[clamp(calc(10*var(--m)),calc(0.8*var(--u)),15px)] text-muted-dark" aria-hidden="true">
            {asc.map((l) => (
              <span key={l.name} className="truncate">
                {l.name}
              </span>
            ))}
          </div>
        </div>
      )}
      {b.targets.length > 0 && (
        <div>
          <h2 className={cn(h2, "mb-0")}>
            Our {b.targets.length === 3 ? "three" : b.targets.length === 2 ? "two" : ""} target{b.targets.length > 1 ? "s" : ""}
            {b.planDay != null && ` · day ${b.planDay} of 90`}
          </h2>
          <ul>
            {b.targets.map((t) => (
              <li key={t.name} className="grid gap-1 border-b border-ink-3 py-[clamp(calc(6*var(--m)),calc(0.6*var(--u)),12px)] last:border-0">
                <div className="flex justify-between gap-3 text-[clamp(calc(14*var(--m)),calc(1.2*var(--u)),24px)] font-bold">
                  <span>{t.name}</span>
                  <span className="tabular-nums">{t.nowText ?? "–"}</span>
                </div>
                <div className="h-[clamp(calc(10*var(--m)),calc(0.9*var(--u)),18px)] overflow-hidden rounded-full bg-ink-3">
                  <i className="block h-full rounded-full bg-green" style={{ width: `${t.pct}%` }} />
                </div>
                <div className="text-[clamp(calc(12*var(--m)),calc(1*var(--u)),18px)] text-muted-dark">
                  {t.fromText} → {t.toText} · {t.pct}% of the way · {t.owner}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Shown when a TV link was replaced or turned off. */
export function TvOff({ reason }: { reason: "off" | "unknown" }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-ink p-8 text-center text-[#f3f5f1] on-ink">
      <div>
        <LogoMark className="mx-auto size-12" inverted />
        <h1 className="mt-4 text-[clamp(calc(24*var(--m)),calc(3*var(--u)),48px)] font-bold">{reason === "off" ? "This TV link was turned off" : "We don't recognize this TV link"}</h1>
        <p className="mt-2 text-[clamp(calc(16*var(--m)),calc(1.5*var(--u)),26px)] text-muted-dark">Ask your owner or manager for the shop&apos;s current TV link. It&apos;s under Shop TV in the dashboard.</p>
      </div>
    </div>
  );
}
