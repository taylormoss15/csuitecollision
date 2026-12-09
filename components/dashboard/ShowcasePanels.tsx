"use client";

import { Check, CircleAlert, PhoneCall, Timer } from "lucide-react";
import { SampleTag } from "@/components/ui/SampleTag";
import { ComparisonBar, SegmentMeter, TrendChart, ValueBar } from "./charts";
import { cn } from "@/lib/cn";

// Every figure in this file is illustrative sample data.

function Frame({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <figure className="rounded-card bg-mist p-2 sm:p-3">
      <div className="overflow-hidden rounded-[10px] bg-white shadow-[0_0_0_1px_var(--color-line),0_12px_32px_-16px_rgba(16,17,16,0.14)]">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-3 sm:px-5">
          <p className="text-[0.875rem] font-medium">{title}</p>
          {aside ?? <SampleTag />}
        </div>
        <div className="p-4 sm:p-5">{children}</div>
      </div>
    </figure>
  );
}

/* -------------------------------------------------------------------------- */

// Targets are set in the monthly executive meeting; top 20% shown for context.
const grossProfit = [
  { label: "Parts", you: 31.0, target: 34.0, top: 38 },
  { label: "Labor", you: 61.5, target: 64.0, top: 66 },
  { label: "Paint and materials", you: 34.2, target: 38.0, top: 42 },
  { label: "Sublet", you: 18.0, target: 22.0, top: 24 },
];

const techs = [
  { name: "Tech A", value: 126 },
  { name: "Tech B", value: 113 },
  { name: "Tech C", value: 98 },
  { name: "Tech D", value: 82 },
];

// Monthly average cycle time (days), Jul–Dec, then projected to the April target.
const cycleActual = [14.1, 13.8, 13.5, 13.1, 12.8, 12.4];
const cycleProjection = [12.0, 11.5, 11.0, 10.5];
// Every other month labelled: this chart is narrow.
const cycleMonths = ["Jul", "", "Sep", "", "Nov", "Dec", "", "Feb", "", "Apr"];

export function OperationsPanel() {
  return (
    <Frame title="Operations · This month">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.75rem] text-muted">
        <span>Gross profit by category</span>
        <span className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-3 rounded-[2px] bg-ink" aria-hidden="true" />
            You
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-3 rounded-[2px] bg-green" aria-hidden="true" />
            Gap to target
          </span>
        </span>
      </div>

      <table className="mt-3 w-full text-left">
        <caption className="sr-only">
          Gross profit by category compared with your targets. Illustrative sample data.
        </caption>
        <thead>
          <tr className="text-[0.6875rem] text-muted">
            <th scope="col" className="pb-1 font-normal">
              <span className="sr-only">Category</span>
            </th>
            <th scope="col" className="pb-1 font-normal">
              <span className="sr-only">Comparison</span>
            </th>
            <th scope="col" className="w-14 pb-1 text-right font-normal">You</th>
            <th scope="col" className="w-16 pb-1 text-right font-normal">Target</th>
          </tr>
        </thead>
        <tbody>
          {grossProfit.map((row, i) => (
            <tr key={row.label} className="border-t border-line">
              <th scope="row" className="w-[34%] py-3 pr-3 text-[0.8125rem] font-normal sm:w-[30%]">
                {row.label}
              </th>
              <td className="py-3 pr-4">
                <ComparisonBar value={row.you} benchmark={row.target} max={75} delay={i * 0.08} />
              </td>
              <td className="py-3 text-right font-mono text-[0.8125rem] font-medium tabular">{row.you.toFixed(1)}%</td>
              <td className="py-3 text-right font-mono text-[0.8125rem] text-green-dark tabular">
                {row.target.toFixed(0)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.35fr]">
        <div className="rounded-[10px] p-4 shadow-[0_0_0_1px_var(--color-line)]">
          <p className="flex items-center justify-between text-[0.75rem] text-muted">
            Technician efficiency
            <span className="font-mono text-green-dark">Target 120%</span>
          </p>
          <ul className="mt-3 space-y-2.5">
            {techs.map((t, i) => (
              <li key={t.name} className="grid grid-cols-[3.5rem_1fr_2.75rem] items-center gap-3 text-[0.75rem]">
                <span>{t.name}</span>
                <ValueBar
                  value={t.value}
                  max={140}
                  delay={0.3 + i * 0.08}
                  barClassName={t.value >= 120 ? "bg-ink" : "bg-line-strong"}
                />
                <span className="text-right font-mono tabular">{t.value}%</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-[10px] p-4 shadow-[0_0_0_1px_var(--color-line)]">
          <p className="flex items-center justify-between gap-2 text-[0.75rem] text-muted">
            <span className="flex items-center gap-1.5">
              <Timer className="size-3.5" aria-hidden="true" />
              Average cycle time
            </span>
            <span className="font-mono text-ink">
              12.4<span className="text-muted"> days</span>
            </span>
          </p>
          <TrendChart
            title="Average cycle time by month, down from 14.1 days in July to 12.4 days in December, projected to reach the 10.5-day target by April. Illustrative sample data."
            actual={cycleActual}
            projection={cycleProjection}
            periods={cycleMonths}
            min={9.5}
            max={15}
            yTicks={[10, 12, 14]}
            unit="d"
            target={{ value: 10.5, label: "Target 10.5d by Apr", align: "left" }}
            className="mt-3 mb-6 h-24"
          />
        </div>
      </div>
    </Frame>
  );
}

/* -------------------------------------------------------------------------- */

const profiles = [
  { name: "Google Business Profile", ok: true },
  { name: "Apple Maps", ok: false, issue: "Hours don't match", yours: "Mon–Fri 7:30–5:30", listed: "Mon–Fri 8:00–5:00" },
  { name: "Yelp", ok: false, issue: "Phone number outdated" },
  { name: "Facebook", ok: true },
];

export function MarketingPanel() {
  return (
    <Frame title="Marketing · Online profiles">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.75rem] text-muted">Business information consistency</p>
          <p className="mt-1.5 font-mono text-[1.75rem] leading-none font-medium tracking-[-0.04em] tabular">
            7<span className="text-[0.9375rem] text-muted">/12 profiles accurate</span>
          </p>
        </div>
        <p className="flex items-center gap-1.5 text-[0.8125rem] text-alert">
          <CircleAlert className="size-3.5" aria-hidden="true" />5 profiles require attention
        </p>
      </div>
      <SegmentMeter value={7} total={12} className="mt-4" />

      <ul className="mt-5 divide-y divide-line rounded-[10px] shadow-[0_0_0_1px_var(--color-line)]">
        {profiles.map((p) => (
          <li key={p.name} className="px-4 py-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-3 text-[0.8125rem] font-medium">
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-6 items-center justify-center rounded-[6px]",
                    p.ok ? "bg-green-soft text-green-dark" : "bg-[#FBEDE7] text-alert",
                  )}
                >
                  {p.ok ? <Check className="size-3.5" strokeWidth={2.5} /> : <CircleAlert className="size-3.5" />}
                </span>
                {p.name}
              </span>
              <span className={cn("text-right text-[0.75rem]", p.ok ? "text-muted" : "text-alert")}>
                {p.ok ? "Matches" : p.issue}
              </span>
            </div>
            {p.yours && (
              <dl className="mt-3 ml-9 grid grid-cols-2 gap-3 rounded-[8px] bg-mist p-3 font-mono text-[0.6875rem]">
                <div>
                  <dt className="text-muted">Your hours</dt>
                  <dd className="mt-1">{p.yours}</dd>
                </div>
                <div>
                  <dt className="text-muted">Listed on Apple Maps</dt>
                  <dd className="mt-1 text-alert line-through decoration-alert/40">{p.listed}</dd>
                </div>
              </dl>
            )}
          </li>
        ))}
        <li className="px-4 py-3 text-[0.75rem] text-muted">+ 8 more profiles checked</li>
      </ul>
    </Frame>
  );
}

/* -------------------------------------------------------------------------- */

const followUps = [
  { who: "2021 Honda CR-V", estimate: 3850, age: 1, reason: "Waiting on insurance approval", tone: "wait" },
  { who: "2019 Ford F-150", estimate: 6420, age: 2, reason: "No answer · 2 calls", tone: "risk" },
  { who: "2022 Toyota Camry", estimate: 2180, age: 3, reason: "Comparing prices", tone: "risk" },
  { who: "2020 Jeep Wrangler", estimate: 4975, age: 4, reason: "Booked: drop-off Thursday", tone: "won" },
  { who: "2018 Nissan Altima", estimate: 1640, age: 6, reason: "Went elsewhere: closer shop", tone: "lost" },
] as const;

const toneClass: Record<string, string> = {
  wait: "bg-mist text-muted",
  risk: "bg-[#FBEDE7] text-alert",
  won: "bg-green-soft text-green-dark",
  lost: "bg-mist text-muted line-through decoration-muted/50",
};

export function LeadsPanel() {
  const open = followUps.filter((f) => f.tone === "wait" || f.tone === "risk");
  const openValue = open.reduce((sum, f) => sum + f.estimate, 0);
  return (
    <Frame
      title="Lead capture · Today's follow-ups"
      aside={
        <span className="rounded-[6px] bg-ink px-2 py-0.5 font-mono text-[0.6875rem] text-white">Coming soon</span>
      }
    >
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Open estimates" value={String(open.length)} />
        <Stat label="Open value" value={`$${openValue.toLocaleString("en-US")}`} />
        <Stat label="Estimates to ROs" value="58%" note="Target 65%" />
      </div>

      <ul className="mt-4 divide-y divide-line rounded-[10px] shadow-[0_0_0_1px_var(--color-line)]">
        {followUps.map((f) => (
          <li key={f.who} className="flex items-center gap-3 px-4 py-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-mist">
              {f.tone === "won" ? (
                <Check className="size-3.5 text-green-dark" aria-hidden="true" strokeWidth={2.5} />
              ) : (
                <PhoneCall className="size-3.5" aria-hidden="true" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-2 text-[0.8125rem] font-medium">
                {f.who}
                <span className="font-mono text-[0.75rem] font-normal text-muted tabular">
                  ${f.estimate.toLocaleString("en-US")} · {f.age}d
                </span>
              </span>
              <span className={cn("mt-1 inline-block rounded-[4px] px-1.5 py-px text-[0.6875rem]", toneClass[f.tone])}>
                {f.reason}
              </span>
            </span>
            {(f.tone === "wait" || f.tone === "risk") && (
              <span className="hidden shrink-0 rounded-[6px] px-2.5 py-1 text-[0.75rem] font-medium shadow-[inset_0_0_0_1px_var(--color-line-strong)] sm:inline">
                Follow up
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[0.75rem] text-muted">
        Every estimate that hasn&apos;t become a repair order, with the reason it&apos;s won or lost.
      </p>
    </Frame>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-[10px] p-3 shadow-[0_0_0_1px_var(--color-line)]">
      <p className="text-[0.6875rem] text-muted">{label}</p>
      <p className="mt-1 font-mono text-lg leading-none font-medium tracking-[-0.03em] tabular">{value}</p>
      {note && <p className="mt-1 font-mono text-[0.625rem] text-green-dark">{note}</p>}
    </div>
  );
}
