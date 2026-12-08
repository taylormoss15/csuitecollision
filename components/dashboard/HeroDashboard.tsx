"use client";

import { motion } from "motion/react";
import {
  ArrowUpRight,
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
import { AreaLine, ComparisonBar, SegmentMeter } from "./charts";
import { cn } from "@/lib/cn";

const ease = [0.25, 1, 0.5, 1] as const;

// Illustrative sample data only. Not real shop or industry figures.
const efficiency = [94, 97, 95, 101, 99, 104, 103, 108, 106, 111, 109, 114];

const sidebar = [
  { icon: LayoutGrid, label: "Overview", active: true },
  { icon: Gauge, label: "Operations" },
  { icon: MapPin, label: "Marketing" },
  { icon: ChartNoAxesColumn, label: "Benchmarks" },
  { icon: Inbox, label: "Leads", soon: true },
];

export function HeroDashboard() {
  return (
    <motion.figure
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay: 0.25, ease }}
      className="relative"
      aria-label="C Suite Collision dashboard showing illustrative sample data"
    >
      <div className="overflow-hidden rounded-card bg-white shadow-[0_0_0_1px_var(--color-line),0_1px_2px_rgba(16,17,16,0.04),0_24px_64px_-24px_rgba(16,17,16,0.18)]">
        {/* App top bar */}
        <div className="flex h-12 items-center justify-between gap-4 border-b border-line px-4">
          <div className="flex min-w-0 items-center gap-3">
            <LogoMark className="size-5" />
            <span className="h-4 w-px bg-line" aria-hidden="true" />
            <span className="flex min-w-0 items-center gap-1.5 text-[0.8125rem] font-medium">
              <span className="truncate">Sample Collision Co.</span>
              <ChevronDown className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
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
          <nav aria-hidden="true" className="hidden w-48 shrink-0 border-r border-line p-3 lg:block">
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
              <p className="font-mono text-[0.625rem] tracking-[0.12em] text-muted">PEER GROUP</p>
              <p className="mt-1.5 text-[0.75rem] leading-snug">Top 20% of similar shops</p>
            </div>
          </nav>

          {/* Main */}
          <div className="min-w-0 flex-1 bg-[#FAFBF9] p-4 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[0.75rem] text-muted">Overview</p>
                <p className="mt-0.5 text-lg font-medium tracking-[-0.02em]">How your shop is doing</p>
              </div>
              <div className="flex items-center gap-1 rounded-control bg-white p-0.5 text-[0.75rem] shadow-[inset_0_0_0_1px_var(--color-line)]">
                <span className="rounded-[6px] px-2.5 py-1 text-muted">Week</span>
                <span className="rounded-[6px] bg-ink px-2.5 py-1 text-white">Month</span>
                <span className="rounded-[6px] px-2.5 py-1 text-muted">Quarter</span>
              </div>
            </div>

            {/* KPI row */}
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <Card delay={0.45}>
                <CardLabel>Parts gross profit</CardLabel>
                <Metric value="31.0" unit="%" />
                <ComparisonBar value={31} benchmark={38} max={50} eager delay={0.7} className="mt-4" />
                <div className="mt-3 flex items-center justify-between text-[0.75rem]">
                  <span className="text-muted">Top 20% peer benchmark</span>
                  <span className="font-mono font-medium tabular">38%</span>
                </div>
              </Card>

              <Card delay={0.55}>
                <CardLabel>Online profile accuracy</CardLabel>
                <Metric value="7" unit="/12" />
                <SegmentMeter value={7} total={12} eager delay={0.8} className="mt-4" />
                <div className="mt-3 flex items-center justify-between text-[0.75rem]">
                  <span className="flex items-center gap-1.5 text-alert">
                    <span className="size-1.5 rounded-full bg-alert" aria-hidden="true" />
                    Five profiles need attention
                  </span>
                  <ArrowUpRight className="size-3.5 text-muted" aria-hidden="true" />
                </div>
              </Card>

              <Card delay={0.65}>
                <CardLabel>Average cycle time</CardLabel>
                <Metric value="12.4" unit=" days" />
                <ComparisonBar value={12.4} benchmark={9.2} max={16} eager delay={0.9} className="mt-4" />
                <div className="mt-3 flex items-center justify-between text-[0.75rem]">
                  <span className="text-muted">Illustrative peer benchmark</span>
                  <span className="font-mono font-medium tabular">9.2 days</span>
                </div>
              </Card>
            </div>

            {/* Chart row */}
            <div className="mt-3 grid gap-3 md:grid-cols-[1.6fr_1fr]">
              <Card delay={0.75}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <CardLabel>Technician efficiency</CardLabel>
                    <Metric value="114" unit="%" />
                  </div>
                  <span className="mt-0.5 inline-flex items-center gap-1 rounded-[6px] bg-green-soft px-1.5 py-0.5 font-mono text-[0.6875rem] text-green-dark">
                    +20 pts in 12 wks
                  </span>
                </div>
                <AreaLine
                  title="Technician efficiency over the last 12 weeks, rising from 94% to 114%. Illustrative sample data."
                  data={efficiency}
                  min={86}
                  max={120}
                  reference={{ value: 100, label: "100%" }}
                  labels={["Wk 1", "Wk 4", "Wk 8", "Wk 12"]}
                  eager
                  delay={1}
                  className="mt-5 mb-6 h-28 sm:h-32"
                />
              </Card>

              <Card delay={0.85}>
                <CardLabel>Where to focus next</CardLabel>
                <ol className="mt-3 divide-y divide-line">
                  {[
                    ["Parts gross profit", "7 pts below top 20%"],
                    ["Online profiles", "5 need attention"],
                    ["Cycle time", "3.2 days over benchmark"],
                  ].map(([title, detail], i) => (
                    <li key={title} className="flex items-center gap-3 py-2.5 first:pt-1 last:pb-0">
                      <span className="font-mono text-[0.6875rem] text-muted">0{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.8125rem] font-medium">{title}</span>
                        <span className="block text-[0.75rem] text-muted">{detail}</span>
                      </span>
                      <ArrowUpRight className="size-3.5 text-muted" aria-hidden="true" />
                    </li>
                  ))}
                </ol>
              </Card>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-4 flex justify-center sm:hidden">
        <SampleTag />
      </figcaption>
      <figcaption className="sr-only">
        All figures shown are illustrative sample data: parts gross profit 31.0% against a top 20% peer benchmark of
        38%; online profile accuracy 7 of 12 with five profiles needing attention; average cycle time 12.4 days against
        an illustrative peer benchmark of 9.2 days; technician efficiency 114%.
      </figcaption>
    </motion.figure>
  );
}

function Card({ children, delay }: { children: React.ReactNode; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease }}
      className="rounded-[10px] bg-white p-4 shadow-[0_0_0_1px_var(--color-line)]"
    >
      {children}
    </motion.div>
  );
}

function CardLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-[0.8125rem] text-muted">{children}</p>;
}

function Metric({ value, unit }: { value: string; unit: string }) {
  return (
    <p className="mt-1.5 font-mono text-[1.75rem] leading-none font-medium tracking-[-0.04em] tabular">
      {value}
      <span className="text-[0.9375rem] tracking-[-0.02em] text-muted">{unit}</span>
    </p>
  );
}
