"use client";

import { motion, useReducedMotion } from "motion/react";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SampleTag } from "@/components/ui/SampleTag";
import { Reveal } from "@/components/ui/Reveal";
import { LeadButton } from "@/components/lead/LeadButton";
import { useEnter } from "@/components/dashboard/charts";
import { cn } from "@/lib/cn";

/* ----------------------------------------------------------------------------
 * Illustrative peer distribution (sample data, not real shops).
 * 80 shops spread so that exactly the top 20% sit at or above 38%,
 * drawn as a dot plot binned to whole percentage points.
 * ------------------------------------------------------------------------- */
const YOU = 31;
const TOP = 38;
const MIN = 18;
const MAX = 50;
const N = 80;

function inverseNormal(p: number) {
  // Acklam's rational approximation, accurate to ~1e-9: plenty for a chart.
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const q = Math.min(p, 1 - p);
  let x: number;
  if (q > 0.02425) {
    const r = p - 0.5;
    const s = r * r;
    x = ((((((a[0] * s + a[1]) * s + a[2]) * s + a[3]) * s + a[4]) * s + a[5]) * r) /
      (((((b[0] * s + b[1]) * s + b[2]) * s + b[3]) * s + b[4]) * s + 1);
    return x;
  }
  const r = Math.sqrt(-2 * Math.log(q));
  x = (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) /
    ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
  return p < 0.5 ? x : -x;
}

const SD = 5.5;
const MEAN = TOP - 0.8416 * SD;
const shops = Array.from({ length: N }, (_, i) => {
  const v = MEAN + SD * inverseNormal((i + 0.5) / N);
  return Math.max(MIN + 0.5, Math.min(MAX - 0.5, v));
});

type Dot = { bin: number; stack: number; top: boolean };
const dots: Dot[] = (() => {
  const counts = new Map<number, number>();
  // Top 20% by rank (exactly 16 of 80 shops).
  return shops.map((v, i) => {
    const bin = Math.floor(v);
    const stack = counts.get(bin) ?? 0;
    counts.set(bin, stack + 1);
    return { bin, stack, top: i >= N * 0.8 };
  });
})();

const VB_W = 1000;
const STEP = VB_W / (MAX - MIN);
const R = STEP * 0.36;
const ROW = R * 2.3;
const BASE = 210;
const xOf = (pct: number) => (pct - MIN) * STEP;

export function Benchmarking() {
  const [ref, entered] = useEnter<HTMLDivElement>();
  const reduce = useReducedMotion();
  const show = entered || !!reduce;

  return (
    <section id="benchmarks" aria-labelledby="bench-title" className="on-ink section-y bg-ink text-white">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-7">
            <Eyebrow onInk>BENCHMARKS AND LEVELS</Eyebrow>
            <h2 id="bench-title" className="mt-5 text-display font-medium">
              Average isn&apos;t
              <br />
              the goal.
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="text-lede text-muted-dark text-pretty">
              See how you compare to the top 20% of shops like yours. Know where you&apos;re falling behind, where
              you&apos;re winning and where to focus next.
            </p>
          </Reveal>
        </div>

        <div ref={ref} className="mt-16 rounded-card border border-ink-3 bg-ink-2 p-5 sm:p-8 lg:mt-24 lg:p-10">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-[0.9375rem] text-muted-dark">Parts gross profit</p>
              <p className="mt-1 text-sm text-muted-dark">Compared with similar shops</p>
            </div>
            <SampleTag onInk />
          </div>

          {/* Headline figures */}
          <dl className="mt-10 grid grid-cols-3 gap-4 sm:gap-8 lg:max-w-3xl">
            <Figure label="Your shop" value="31" suffix="%" className="text-white" />
            <Figure label="Top 20% of shops" value="38" suffix="%" className="text-green" />
            <Figure label="Gap" value="7" suffix=" pts" className="text-white" muted />
          </dl>

          {/* Distribution */}
          <div className="mt-12 lg:mt-16">
            <svg
              viewBox={`-20 0 ${VB_W + 40} 280`}
              className="block h-auto w-full overflow-visible"
              role="img"
              aria-label="Dot plot of 80 illustrative peer shops by parts gross profit. Your shop is at 31%. The top 20% of shops are at 38% or above, a gap of 7 percentage points. Sample data."
            >
              {/* Opportunity band */}
              <motion.rect
                x={xOf(YOU)}
                y={20}
                height={BASE - 8}
                fill="#A3F550"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: show ? xOf(TOP) - xOf(YOU) : 0, opacity: show ? 0.1 : 0 }}
                transition={{ duration: 0.9, delay: 0.9, ease: [0.25, 1, 0.5, 1] }}
              />

              {dots.map((d, i) => {
                const cx = xOf(d.bin + 0.5);
                const cy = BASE - R - d.stack * ROW;
                return (
                  <motion.circle
                    key={i}
                    cx={cx}
                    cy={cy}
                    r={R}
                    fill={d.top ? "#A3F550" : d.bin === YOU && d.stack === 0 ? "#FFFFFF" : "#3C403B"}
                    initial={{ opacity: reduce ? 1 : 0 }}
                    animate={{ opacity: show ? 1 : 0 }}
                    transition={{ duration: 0.4, delay: reduce ? 0 : 0.1 + (d.bin - MIN) * 0.025 }}
                  />
                );
              })}

              {/* Axis */}
              <line x1={0} x2={VB_W} y1={BASE + 6} y2={BASE + 6} stroke="#2A2D2A" strokeWidth={2} />
              {[20, 25, 30, 35, 40, 45, 50].map((t) => (
                <g key={t}>
                  <line x1={xOf(t)} x2={xOf(t)} y1={BASE + 6} y2={BASE + 14} stroke="#3C403B" strokeWidth={2} />
                  <text
                    x={xOf(t)}
                    y={BASE + 40}
                    textAnchor="middle"
                    fill="#A1A79F"
                    className={`font-mono [font-size:20px] max-sm:translate-y-3 max-sm:[font-size:36px] ${t % 10 ? "max-sm:hidden" : ""}`}
                  >
                    {t}%
                  </text>
                </g>
              ))}

              {/* Markers */}
              <Marker x={xOf(YOU)} label="You · 31%" color="#FFFFFF" show={show} delay={0.6} anchor="end" />
              <Marker x={xOf(TOP)} label="Top 20% · 38%" color="#A3F550" show={show} delay={0.75} />
            </svg>
          </div>

        </div>

        <Levels />
      </Container>
    </section>
  );
}

/* ----------------------------------------------------------------------------
 * Levels and targets. Illustrative sample data; level names and score bands
 * are proposals awaiting validation (see the strategic blueprint).
 * ------------------------------------------------------------------------- */

const LEVELS = [
  { name: "Elite", min: 90 },
  { name: "Premier", min: 80 },
  { name: "Advanced", min: 70 },
  { name: "Established", min: 60 },
  { name: "Progressing", min: 50 },
  { name: "Developing", min: 40 },
  { name: "Foundational", min: 30 },
  { name: "Emerging", min: 0 },
];

const levelOf = (score: number) => LEVELS.find((l) => score >= l.min)!;
const nextOf = (score: number) => [...LEVELS].reverse().find((l) => l.min > score);

const OVERALL = 74;

const categories = [
  { name: "Financial performance", score: 78 },
  { name: "Labor", score: 82 },
  { name: "Operations", score: 71 },
  { name: "Estimating", score: 67 },
  { name: "Capture", score: 64 },
  { name: "Marketing", score: 58 },
  { name: "Customer experience", score: 86 },
  { name: "Repair quality and safety", score: 91 },
];

function Levels() {
  const current = levelOf(OVERALL);
  const next = nextOf(OVERALL);
  return (
    <div className="mt-6 rounded-card border border-ink-3 bg-ink-2 p-5 sm:p-8 lg:p-10">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-xl">
          <h3 className="text-title font-medium">Level up every part of your business.</h3>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-dark">
            Each area gets its own score, level and next target, so you can improve one at a time. Together they make
            your overall ranking. Every shop can reach Elite; there&apos;s no curve.
          </p>
        </div>
        <SampleTag onInk />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[17rem_1fr] lg:gap-14">
        {/* Overall ranking + ladder */}
        <div>
          <p className="text-[0.8125rem] text-muted-dark">Overall ranking</p>
          <p className="mt-2 font-mono text-[4rem] leading-none font-medium tracking-[-0.05em] tabular">
            {OVERALL}
            <span className="text-[0.35em] tracking-[-0.02em] text-muted-dark">/100</span>
          </p>
          <p className="mt-3 text-[0.9375rem]">
            <span className="text-green">{current.name}</span>
            {next && <span className="text-muted-dark"> · {next.min - OVERALL} pts to {next.name}</span>}
          </p>
          <ol className="mt-6 space-y-1" aria-label="Achievement levels">
            {LEVELS.map((l, i) => {
              const isCurrent = l.name === current.name;
              const max = i === 0 ? 100 : LEVELS[i - 1].min - 1;
              return (
                <li
                  key={l.name}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "flex items-center justify-between rounded-[6px] px-2.5 py-1 text-[0.8125rem]",
                    isCurrent ? "bg-green font-medium text-ink" : "text-muted-dark",
                  )}
                >
                  <span>
                    <span className={cn("mr-2.5 font-mono text-[0.6875rem]", isCurrent ? "text-ink" : "text-muted-dark")}>
                      0{i + 1}
                    </span>
                    {l.name}
                  </span>
                  <span className="font-mono text-[0.6875rem] tabular">
                    {l.min}–{max}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Category levels and targets */}
        <div>
          <div className="hidden grid-cols-[1fr_7rem_6.5rem] gap-4 border-b border-ink-3 pb-2 text-[0.75rem] text-muted-dark sm:grid">
            <span>Area</span>
            <span>Level</span>
            <span className="text-right">Next target</span>
          </div>
          <ul>
            {categories.map((c, i) => {
              const lvl = levelOf(c.score);
              const nxt = nextOf(c.score);
              return (
                <li
                  key={c.name}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-ink-3 py-3.5 sm:grid-cols-[1fr_7rem_6.5rem]"
                >
                  <div className="min-w-0">
                    <p className="flex items-baseline justify-between gap-3 text-[0.875rem]">
                      {c.name}
                      <span className="font-mono text-[0.8125rem] tabular">{c.score}</span>
                    </p>
                    <div className="relative mt-2 h-1.5 rounded-full bg-ink-3" aria-hidden="true">
                      <motion.div
                        className="absolute inset-y-0 left-0 rounded-full bg-white"
                        initial={{ width: 0 }}
                        whileInView={{ width: `${c.score}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: i * 0.05, ease: [0.25, 1, 0.5, 1] }}
                      />
                      {nxt && (
                        <span
                          className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-green"
                          style={{ left: `${nxt.min}%` }}
                        />
                      )}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "justify-self-end rounded-[4px] px-1.5 py-0.5 font-mono text-[0.6875rem] sm:justify-self-start",
                      lvl.name === "Elite" ? "bg-green text-ink" : "bg-ink-3 text-white",
                    )}
                  >
                    {lvl.name}
                  </span>
                  <span className="col-span-2 text-[0.75rem] text-muted-dark sm:col-span-1 sm:text-right">
                    {nxt ? (
                      <>
                        <span className="text-green">{nxt.name}</span> at {nxt.min}
                      </>
                    ) : (
                      "Keep it up"
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-6 border-t border-ink-3 pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-[0.9375rem] text-muted-dark">
          See where your shop ranks today, and the next target for every part of the business.
        </p>
        <LeadButton source="benchmarks" variant="green" size="lg" arrow className="w-full sm:w-auto">
          See how your shop ranks
        </LeadButton>
      </div>
    </div>
  );
}

function Figure({
  label,
  value,
  suffix,
  className,
  muted,
}: {
  label: string;
  value: string;
  suffix: string;
  className: string;
  muted?: boolean;
}) {
  return (
    <div className={muted ? "border-l border-ink-3 pl-4 sm:pl-8" : undefined}>
      <dt className="min-h-[2.5em] text-[0.8125rem] leading-tight text-muted-dark sm:min-h-0">{label}</dt>
      <dd
        className={`mt-2 font-mono text-[2.25rem] leading-none font-medium tracking-[-0.05em] tabular sm:text-[3.5rem] lg:text-[4.5rem] ${className}`}
      >
        {value}
        <span className="text-[0.4em] tracking-[-0.02em] text-muted-dark">{suffix}</span>
      </dd>
    </div>
  );
}

function Marker({
  x,
  label,
  color,
  show,
  delay,
  anchor = "start",
}: {
  x: number;
  label: string;
  color: string;
  show: boolean;
  delay: number;
  anchor?: "start" | "end";
}) {
  return (
    <motion.g
      initial={{ opacity: 0 }}
      animate={{ opacity: show ? 1 : 0 }}
      transition={{ duration: 0.5, delay }}
    >
      <line x1={x} x2={x} y1={14} y2={BASE + 6} stroke={color} strokeWidth={2} />
      <text
        x={anchor === "start" ? x + 10 : x - 10}
        y={22}
        textAnchor={anchor}
        fill={color}
        fontWeight={500}
        className="font-mono [font-size:20px] max-sm:[font-size:34px]"
      >
        {label}
      </text>
    </motion.g>
  );
}
