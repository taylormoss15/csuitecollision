"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import {
  Building2,
  ChartNoAxesColumn,
  ChevronDown,
  Gauge,
  Inbox,
  LayoutGrid,
  MapPin,
  Search,
} from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { SampleTag } from "@/components/ui/SampleTag";
import { cn } from "@/lib/cn";

const ease = [0.25, 1, 0.5, 1] as const;

/* ----------------------------------------------------------------------------
 * Illustrative sample data only. Not real shops or industry figures.
 * Group figures are simple averages of the four locations.
 * ------------------------------------------------------------------------- */

type MetricKey = "partsGp" | "laborGp" | "cycle" | "efficiency";

type Location = {
  name: string;
  partsGp: number;
  laborGp: number;
  cycle: number;
  efficiency: number;
  profiles: number; // accurate, out of 12
};

const locations: Location[] = [
  { name: "Northside", partsGp: 36.2, laborGp: 66.1, cycle: 9.8, efficiency: 118, profiles: 11 },
  { name: "Downtown", partsGp: 33.5, laborGp: 63.0, cycle: 11.0, efficiency: 109, profiles: 9 },
  { name: "Eastgate", partsGp: 30.1, laborGp: 60.2, cycle: 12.6, efficiency: 101, profiles: 7 },
  { name: "Riverside", partsGp: 31.8, laborGp: 61.4, cycle: 13.9, efficiency: 96, profiles: 6 },
];

const metrics: Record<
  MetricKey,
  { label: string; short: string; unit: string; decimals: number; max: number; peer: number; lowerIsBetter?: boolean }
> = {
  partsGp: { label: "Parts gross profit", short: "Parts GP", unit: "%", decimals: 1, max: 45, peer: 38 },
  laborGp: { label: "Labor gross profit", short: "Labor GP", unit: "%", decimals: 1, max: 75, peer: 66 },
  cycle: { label: "Average cycle time", short: "Cycle time", unit: " days", decimals: 1, max: 16, peer: 9.2, lowerIsBetter: true },
  efficiency: { label: "Technician efficiency", short: "Tech efficiency", unit: "%", decimals: 0, max: 130, peer: 115 },
};

const metricOrder: MetricKey[] = ["partsGp", "laborGp", "cycle", "efficiency"];

const avg = (k: keyof Location) =>
  locations.reduce((sum, l) => sum + (l[k] as number), 0) / locations.length;

const fmt = (k: MetricKey, v: number) => `${v.toFixed(metrics[k].decimals)}${metrics[k].unit}`;

function best(k: MetricKey) {
  const sorted = [...locations].sort((a, b) => (metrics[k].lowerIsBetter ? a[k] - b[k] : b[k] - a[k]));
  return { best: sorted[0], worst: sorted[sorted.length - 1] };
}

const totalProfiles = locations.length * 12;
const accurateProfiles = locations.reduce((s, l) => s + l.profiles, 0);

/* ----------------------------------------------------------------------------
 * Top 5 actions.
 * Each location is compared with the group's best location on every metric;
 * the group's best location is compared with the top 20% of peers instead.
 * Gaps are ranked by a simple weighted size. TODO(product): replace WEIGHTS
 * with real prioritization (for example, estimated dollar impact).
 * ------------------------------------------------------------------------- */

type Area = "Operations" | "Marketing";
type Action = { title: string; detail: string; area: Area; location?: string; score: number };

// How big a gap has to be to count as "1": 8 pts of parts GP ≈ 10 pts labor GP ≈ 5 days ≈ 25 pts efficiency ≈ 12 profiles.
const WEIGHTS: Record<MetricKey | "profiles", number> = { partsGp: 8, laborGp: 10, cycle: 5, efficiency: 25, profiles: 12 };

const verbs: Record<MetricKey, string> = {
  partsGp: "Raise parts gross profit",
  laborGp: "Raise labor gross profit",
  cycle: "Cut cycle time",
  efficiency: "Lift technician efficiency",
};

function gapText(k: MetricKey, gap: number) {
  return k === "cycle" ? `${gap.toFixed(1)} days` : metrics[k].unit === "%" && metrics[k].decimals === 0 ? `${gap.toFixed(0)} pts` : `${gap.toFixed(1)} pts`;
}

function locationActions(l: Location): Action[] {
  const gaps: Action[] = [];
  const shares: Action[] = [];
  for (const k of metricOrder) {
    const m = metrics[k];
    const { best: b } = best(k);
    const isBest = b.name === l.name;
    const target = isBest ? m.peer : b[k];
    const gap = m.lowerIsBetter ? l[k] - target : target - l[k];
    const against = isBest ? "for the top 20% of peers" : `at ${b.name}`;
    if (gap > 0.05) {
      gaps.push({
        title: verbs[k],
        detail: `${fmt(k, l[k])} vs ${fmt(k, target)} ${against} · ${gapText(k, gap)} gap`,
        area: "Operations",
        location: l.name,
        score: gap / WEIGHTS[k],
      });
    } else if (isBest) {
      shares.push({
        title: `Share what's working: ${m.label.toLowerCase()}`,
        detail: `${l.name} leads the group at ${fmt(k, l[k])}, at or above the top 20%`,
        area: "Operations",
        location: l.name,
        score: 0,
      });
    }
  }
  const missing = 12 - l.profiles;
  if (missing > 0) {
    gaps.push({
      title: `Fix ${missing} online profile${missing === 1 ? "" : "s"}`,
      detail: `${l.profiles} of 12 accurate · hours, address or phone don't match`,
      area: "Marketing",
      location: l.name,
      score: missing / WEIGHTS.profiles,
    });
  }
  return [...gaps.sort((a, b) => b.score - a.score), ...shares].slice(0, 5);
}

const actionsByLocation = Object.fromEntries(locations.map((l) => [l.name, locationActions(l)])) as Record<string, Action[]>;

const groupActions: Action[] = (() => {
  // The biggest gap for each metric, so the group list covers different problems.
  const seen = new Set<string>();
  const metricGaps = locations
    .flatMap((l) => actionsByLocation[l.name])
    .filter((a) => a.area === "Operations" && a.score > 0)
    .sort((a, b) => b.score - a.score)
    .filter((a) => (seen.has(a.title) ? false : (seen.add(a.title), true)))
    .slice(0, 4);
  const worstProfiles = [...locations].sort((a, b) => a.profiles - b.profiles)[0];
  return [
    ...metricGaps,
    {
      title: `Fix ${totalProfiles - accurateProfiles} online profiles across the group`,
      detail: `${accurateProfiles} of ${totalProfiles} accurate · most at ${worstProfiles.name} (${12 - worstProfiles.profiles})`,
      area: "Marketing" as Area,
      score: 0,
    },
  ];
})();

const sidebar = [
  { icon: LayoutGrid, label: "Group overview", active: true },
  { icon: Building2, label: "Locations" },
  { icon: Gauge, label: "Operations" },
  { icon: MapPin, label: "Marketing" },
  { icon: ChartNoAxesColumn, label: "Benchmarks" },
  { icon: Inbox, label: "Leads", soon: true },
];

export function MsoDashboard() {
  const [metric, setMetric] = useState<MetricKey>("partsGp");

  return (
    <motion.figure
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, ease }}
      aria-label="Multi-location dashboard comparing four locations. Illustrative sample data."
    >
      <div className="overflow-hidden rounded-card bg-white shadow-[0_0_0_1px_var(--color-line),0_1px_2px_rgba(16,17,16,0.04),0_24px_64px_-24px_rgba(16,17,16,0.18)]">
        {/* Top bar */}
        <div className="flex h-12 items-center justify-between gap-4 border-b border-line px-4">
          <div className="flex min-w-0 items-center gap-3">
            <LogoMark className="size-5" />
            <span className="h-4 w-px bg-line" aria-hidden="true" />
            <span className="flex min-w-0 items-center gap-1.5 text-[0.8125rem] font-medium">
              <span className="truncate">Sample Collision Group</span>
              <ChevronDown className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
            </span>
            <span className="hidden rounded-[6px] bg-mist px-2 py-0.5 text-[0.75rem] text-muted sm:inline">
              All locations · 4
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:block">
              <SampleTag />
            </span>
            <span className="hidden h-8 items-center gap-2 rounded-control px-2.5 text-[0.8125rem] text-muted shadow-[inset_0_0_0_1px_var(--color-line)] md:inline-flex">
              <Search className="size-3.5" aria-hidden="true" />
              Search
              <kbd className="ml-4 font-mono text-[0.6875rem]">⌘K</kbd>
            </span>
          </div>
        </div>

        <div className="flex">
          {/* Sidebar */}
          <nav aria-hidden="true" className="hidden w-52 shrink-0 border-r border-line p-3 lg:block">
            <ul className="space-y-0.5">
              {sidebar.map(({ icon: Icon, label, active, soon }) => (
                <li
                  key={label}
                  className={cn(
                    "flex h-8 items-center gap-2.5 rounded-[6px] px-2.5 text-[0.8125rem]",
                    active ? "bg-mist font-medium text-ink" : "text-muted",
                  )}
                >
                  <Icon className="size-[15px]" strokeWidth={1.75} />
                  {label}
                  {soon && <span className="ml-auto font-mono text-[0.625rem] text-muted">Soon</span>}
                </li>
              ))}
            </ul>
            <div className="mt-6 border-t border-line px-2.5 pt-4">
              <p className="font-mono text-[0.625rem] tracking-[0.12em] text-muted">LOCATIONS</p>
              <ul className="mt-2.5 space-y-2 text-[0.75rem]">
                {locations.map((l) => (
                  <li key={l.name} className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-line-strong" />
                    {l.name}
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          {/* Main */}
          <div className="min-w-0 flex-1 bg-[#FAFBF9] p-4 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[0.75rem] text-muted">Group overview</p>
                <p className="mt-0.5 text-lg font-medium tracking-[-0.02em]">How your locations compare</p>
              </div>
              <div className="flex items-center gap-1 rounded-control bg-white p-0.5 text-[0.75rem] shadow-[inset_0_0_0_1px_var(--color-line)]">
                <span className="rounded-[6px] px-2.5 py-1 text-muted">Week</span>
                <span className="rounded-[6px] bg-ink px-2.5 py-1 text-white">Month</span>
                <span className="rounded-[6px] px-2.5 py-1 text-muted">Quarter</span>
              </div>
            </div>

            {/* Group KPIs */}
            <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
              {(["partsGp", "cycle", "efficiency"] as MetricKey[]).map((k, i) => {
                const { best: b } = best(k);
                return (
                  <Card key={k} delay={0.15 + i * 0.06}>
                    <p className="text-[0.8125rem] text-muted">Group {metrics[k].label.toLowerCase()}</p>
                    <Metric value={avg(k).toFixed(metrics[k].decimals)} unit={metrics[k].unit} />
                    <p className="mt-3 flex flex-wrap justify-between gap-x-2 text-[0.75rem]">
                      <span className="text-muted">Best: {b.name}</span>
                      <span className="font-mono tabular">{fmt(k, b[k])}</span>
                    </p>
                  </Card>
                );
              })}
              <Card delay={0.33}>
                <p className="text-[0.8125rem] text-muted">Online profiles accurate</p>
                <Metric value={String(accurateProfiles)} unit={`/${totalProfiles}`} />
                <p className="mt-3 flex items-center gap-1.5 text-[0.75rem] text-alert">
                  <span className="size-1.5 rounded-full bg-alert" aria-hidden="true" />
                  {totalProfiles - accurateProfiles} need attention
                </p>
              </Card>
            </div>

            {/* Comparison + gaps */}
            <div className="mt-3 grid gap-3 lg:grid-cols-[1.65fr_1fr]">
              <Card delay={0.4}>
                <ComparisonChart metric={metric} onChange={setMetric} />
              </Card>
              <Card delay={0.46}>
                <TopActions />
              </Card>
            </div>

            {/* Scorecard table */}
            <Card delay={0.52} flush className="mt-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
                <p className="text-[0.8125rem] text-muted">Location scorecard</p>
                <p className="flex items-center gap-3 text-[0.6875rem] text-muted">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-[2px] bg-green" aria-hidden="true" />
                    Best in group
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-[2px] bg-[#F2D9CF]" aria-hidden="true" />
                    Needs focus
                  </span>
                </p>
              </div>
              <div className="relative mt-2 overflow-x-auto">
                <table className="w-full min-w-[40rem] text-left text-[0.8125rem]">
                  <caption className="sr-only">
                    Scorecard for each location, with group average and top 20% peer benchmark. Illustrative sample
                    data.
                  </caption>
                  <thead>
                    <tr className="border-b border-line text-[0.75rem] text-muted">
                      <th scope="col" className="px-4 py-2.5 font-normal">Location</th>
                      {metricOrder.map((k) => (
                        <th key={k} scope="col" className="px-3 py-2.5 text-right font-normal">
                          {metrics[k].short}
                        </th>
                      ))}
                      <th scope="col" className="px-4 py-2.5 text-right font-normal">Profiles</th>
                    </tr>
                  </thead>
                  <tbody>
                    {locations.map((l) => (
                      <tr key={l.name} className="border-b border-line">
                        <th scope="row" className="px-4 py-2.5 font-medium">{l.name}</th>
                        {metricOrder.map((k) => {
                          const { best: b, worst: w } = best(k);
                          const isBest = b.name === l.name;
                          const isWorst = w.name === l.name;
                          return (
                            <td key={k} className="px-3 py-2 text-right">
                              <span
                                className={cn(
                                  "inline-block rounded-[6px] px-1.5 py-0.5 font-mono tabular",
                                  isBest && "bg-green text-ink",
                                  isWorst && "bg-[#FBEDE7] text-alert",
                                )}
                              >
                                {fmt(k, l[k])}
                                {isBest && <span className="sr-only"> (best in group)</span>}
                                {isWorst && <span className="sr-only"> (needs focus)</span>}
                              </span>
                            </td>
                          );
                        })}
                        <td className="px-4 py-2 text-right font-mono tabular">
                          <span className={cn(l.profiles <= 6 && "text-alert")}>{l.profiles}</span>
                          <span className="text-muted">/12</span>
                        </td>
                      </tr>
                    ))}
                    <tr className="border-b border-line bg-mist/50">
                      <th scope="row" className="px-4 py-2.5 font-medium">Group average</th>
                      {metricOrder.map((k) => (
                        <td key={k} className="px-3 py-2.5 text-right font-mono tabular">
                          <span className="px-1.5">{fmt(k, avg(k))}</span>
                        </td>
                      ))}
                      <td className="px-4 py-2.5 text-right font-mono tabular">
                        {(accurateProfiles / locations.length).toFixed(1)}
                        <span className="text-muted">/12</span>
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-2.5 font-normal text-muted">Top 20% of peers</th>
                      {metricOrder.map((k) => (
                        <td key={k} className="px-3 py-2.5 text-right font-mono text-muted tabular">
                          <span className="px-1.5">{fmt(k, metrics[k].peer)}</span>
                        </td>
                      ))}
                      <td className="px-4 py-2.5 text-right font-mono text-muted">—</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      </div>
      <figcaption className="mt-4 flex justify-center sm:hidden">
        <SampleTag />
      </figcaption>
    </motion.figure>
  );
}

/* -------------------------------------------------------------------------- */

function TopActions() {
  const [scope, setScope] = useState<string>("group");
  const id = useId();
  const list = scope === "group" ? groupActions : actionsByLocation[scope];

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={`${id}-scope`} className="text-[0.8125rem] text-muted">
          Top 5 actions
        </label>
        <span className="relative">
          <select
            id={`${id}-scope`}
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            className="h-8 appearance-none rounded-control bg-white pr-8 pl-2.5 text-[0.75rem] font-medium shadow-[inset_0_0_0_1px_var(--color-line-strong)] outline-none hover:shadow-[inset_0_0_0_1px_var(--color-ink)]"
          >
            <option value="group">Whole group</option>
            {locations.map((l) => (
              <option key={l.name} value={l.name}>
                {l.name}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
        </span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.ol
          key={scope}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25, ease }}
          aria-live="polite"
          className="mt-3 divide-y divide-line"
        >
          {list.map((a, i) => (
            <li key={a.title + (a.location ?? "")} className="flex items-start gap-3 py-2.5 first:pt-1 last:pb-0">
              <span className="mt-0.5 font-mono text-[0.6875rem] text-muted">0{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.8125rem] font-medium">
                  {a.title}
                  {scope === "group" && a.location && (
                    <span className="rounded-[4px] bg-mist px-1.5 py-px text-[0.6875rem] font-normal text-muted">
                      {a.location}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-[0.75rem] leading-snug text-muted">{a.detail}</span>
              </span>
              <span
                className={cn(
                  "mt-0.5 shrink-0 rounded-[4px] px-1.5 py-px font-mono text-[0.625rem]",
                  a.area === "Marketing" ? "bg-[#FBEDE7] text-alert" : "bg-green-soft text-green-dark",
                )}
              >
                {a.area === "Marketing" ? "MKT" : "OPS"}
                <span className="sr-only"> ({a.area})</span>
              </span>
            </li>
          ))}
        </motion.ol>
      </AnimatePresence>
    </div>
  );
}

function ComparisonChart({ metric, onChange }: { metric: MetricKey; onChange: (k: MetricKey) => void }) {
  const m = metrics[metric];
  const id = useId();
  const group = avg(metric);
  const pct = (v: number) => (v / m.max) * 100;
  const { best: b } = best(metric);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p id={`${id}-label`} className="text-[0.8125rem] text-muted">
          Compare locations
        </p>
        <div
          role="radiogroup"
          aria-labelledby={`${id}-label`}
          className="flex flex-wrap gap-1 rounded-control bg-mist p-0.5 text-[0.75rem]"
        >
          {metricOrder.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={metric === k}
              onClick={() => onChange(k)}
              className={cn(
                "rounded-[6px] px-2.5 py-1 transition-colors",
                metric === k ? "bg-white text-ink shadow-[0_0_0_1px_var(--color-line)]" : "text-muted hover:text-ink",
              )}
            >
              {metrics[k].short}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 text-[0.75rem] text-muted">
        {m.label}
        {m.lowerIsBetter ? " · lower is better" : ""}
      </p>

      <ul className="mt-3 space-y-3.5">
        {locations.map((l, i) => (
          <li
            key={l.name}
            className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 text-[0.8125rem] sm:grid-cols-[5.5rem_1fr_4.5rem]"
          >
            <span className={cn(l.name === b.name && "font-medium")}>{l.name}</span>
            <span className="col-span-2 row-start-2 relative h-6 rounded-[4px] bg-mist sm:col-span-1 sm:row-start-1 sm:col-start-2">
              <motion.span
                className={cn("absolute inset-y-0 left-0 rounded-[4px]", l.name === b.name ? "bg-ink" : "bg-[#3C403B]/80")}
                initial={{ width: 0 }}
                animate={{ width: `${pct(l[metric])}%` }}
                transition={{ duration: 0.6, delay: i * 0.05, ease }}
              />
              {/* Reference lines, drawn per row so they always align with the bars. */}
              <motion.span
                aria-hidden="true"
                className="absolute -inset-y-1 border-l border-dashed border-muted"
                animate={{ left: `${pct(group)}%` }}
                transition={{ duration: 0.6, ease }}
              />
              <motion.span
                aria-hidden="true"
                className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-green"
                animate={{ left: `${pct(m.peer)}%` }}
                transition={{ duration: 0.6, ease }}
              />
            </span>
            <span className="text-right font-mono tabular sm:col-start-3 sm:row-start-1">{fmt(metric, l[metric])}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-[0.75rem] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-3 border-l border-dashed border-muted" aria-hidden="true" />
          Group average <span className="font-mono text-ink tabular">{fmt(metric, group)}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-0.5 bg-green" aria-hidden="true" />
          Top 20% of peers <span className="font-mono text-ink tabular">{fmt(metric, m.peer)}</span>
        </span>
      </div>
    </div>
  );
}

function Card({
  children,
  delay,
  className,
  flush,
}: {
  children: React.ReactNode;
  delay: number;
  className?: string;
  flush?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease }}
      className={cn("rounded-[10px] bg-white shadow-[0_0_0_1px_var(--color-line)]", !flush && "p-4", className)}
    >
      {children}
    </motion.div>
  );
}

function Metric({ value, unit }: { value: string; unit: string }) {
  return (
    <p className="mt-1.5 font-mono text-[1.75rem] leading-none font-medium tracking-[-0.04em] tabular">
      {value}
      <span className="text-[0.9375rem] tracking-[-0.02em] text-muted">{unit}</span>
    </p>
  );
}
