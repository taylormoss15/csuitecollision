"use client";

import { Check, CircleAlert, Inbox, PhoneMissed, Timer } from "lucide-react";
import { SampleTag } from "@/components/ui/SampleTag";
import { ComparisonBar, SegmentMeter, ValueBar } from "./charts";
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

const grossProfit = [
  { label: "Parts", you: 31.0, top: 38.0 },
  { label: "Labor", you: 61.5, top: 66.0 },
  { label: "Paint and materials", you: 34.2, top: 42.0 },
  { label: "Sublet", you: 18.0, top: 24.0 },
];

const techs = [
  { name: "Tech A", value: 126 },
  { name: "Tech B", value: 113 },
  { name: "Tech C", value: 98 },
  { name: "Tech D", value: 82 },
];

export function OperationsPanel() {
  return (
    <Frame title="Operations · This month">
      <div className="flex items-center justify-between text-[0.75rem] text-muted">
        <span>Gross profit by category</span>
        <span className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-3 rounded-[2px] bg-ink" aria-hidden="true" />
            You
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-3 rounded-[2px] bg-green" aria-hidden="true" />
            Gap to top 20%
          </span>
        </span>
      </div>

      <table className="mt-3 w-full text-left">
        <caption className="sr-only">
          Gross profit by category compared with the top 20% of similar shops. Illustrative sample data.
        </caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Comparison</th>
            <th scope="col">Your shop</th>
            <th scope="col">Top 20%</th>
          </tr>
        </thead>
        <tbody>
          {grossProfit.map((row, i) => (
            <tr key={row.label} className="border-t border-line first:border-t-0">
              <th scope="row" className="w-[34%] py-3.5 pr-3 text-[0.8125rem] font-normal sm:w-[30%]">
                {row.label}
              </th>
              <td className="py-3.5 pr-4">
                <ComparisonBar value={row.you} benchmark={row.top} max={75} delay={i * 0.08} />
              </td>
              <td className="w-14 py-3.5 text-right font-mono text-[0.8125rem] font-medium tabular">
                {row.you.toFixed(1)}%
              </td>
              <td className="w-14 py-3.5 text-right font-mono text-[0.8125rem] text-muted tabular">
                {row.top.toFixed(0)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-[10px] p-4 shadow-[0_0_0_1px_var(--color-line)]">
          <p className="text-[0.75rem] text-muted">Technician efficiency</p>
          <ul className="mt-3 space-y-2.5">
            {techs.map((t, i) => (
              <li key={t.name} className="grid grid-cols-[3.5rem_1fr_2.75rem] items-center gap-3 text-[0.75rem]">
                <span>{t.name}</span>
                <ValueBar
                  value={t.value}
                  max={140}
                  delay={0.3 + i * 0.08}
                  barClassName={t.value >= 100 ? "bg-ink" : "bg-line-strong"}
                />
                <span className="text-right font-mono tabular">{t.value}%</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col rounded-[10px] p-4 shadow-[0_0_0_1px_var(--color-line)]">
          <p className="flex items-center gap-1.5 text-[0.75rem] text-muted">
            <Timer className="size-3.5" aria-hidden="true" />
            Average cycle time
          </p>
          <p className="mt-2 font-mono text-[1.75rem] leading-none font-medium tracking-[-0.04em] tabular">
            12.4<span className="text-[0.9375rem] text-muted"> days</span>
          </p>
          <div className="mt-auto pt-5">
            <ComparisonBar value={12.4} benchmark={9.2} max={16} delay={0.5} />
            <p className="mt-3 flex justify-between text-[0.75rem]">
              <span className="text-muted">Peer benchmark</span>
              <span className="font-mono tabular">9.2 days</span>
            </p>
          </div>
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

export function LeadsPanel() {
  const items = [
    { icon: PhoneMissed, title: "Missed inquiries", body: "Calls and messages that never got an answer." },
    { icon: Timer, title: "Lead follow-up", body: "Who needs a call back, and how long they've waited." },
    { icon: Inbox, title: "Inquiry tracking", body: "Every inquiry, from first contact to repair order." },
  ];
  return (
    <Frame
      title="Lead capture"
      aside={
        <span className="rounded-[6px] bg-ink px-2 py-0.5 font-mono text-[0.6875rem] text-white">Coming soon</span>
      }
    >
      <p className="text-[0.8125rem] text-muted">A preview of what&apos;s in development. Not yet available.</p>
      <ul className="mt-5 space-y-3">
        {items.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex gap-4 rounded-[10px] p-4 shadow-[0_0_0_1px_var(--color-line)]">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-mist">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.875rem] font-medium">{title}</p>
              <p className="mt-0.5 text-[0.8125rem] text-muted">{body}</p>
              <div aria-hidden="true" className="mt-3 space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-mist" />
                <div className="h-1.5 w-2/3 rounded-full bg-mist" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Frame>
  );
}
