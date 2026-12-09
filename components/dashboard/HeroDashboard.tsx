"use client";

import { motion } from "motion/react";
import {
  ArrowUpRight,
  Target,
  ChevronDown,
  Gauge,
  Inbox,
  LayoutGrid,
  MapPin,
  Search,
} from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { SampleTag } from "@/components/ui/SampleTag";
import { ComparisonBar, SegmentMeter, TrendChart } from "./charts";
import { cn } from "@/lib/cn";

const ease = [0.25, 1, 0.5, 1] as const;

// Illustrative sample data only. Not real shop or industry figures.
// Monthly technician efficiency, Jun–Dec, then the projected path to the March target.
const efficiency = [94, 98, 101, 104, 108, 111, 114];
const efficiencyProjection = [116, 118, 120];
const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];

const sidebar = [
  { icon: LayoutGrid, label: "Overview", active: true },
  { icon: Gauge, label: "Operations" },
  { icon: MapPin, label: "Marketing" },
  { icon: Target, label: "Targets and levels" },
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
              <p className="font-mono text-[0.625rem] tracking-[0.12em] text-muted">SHOP RANKING</p>
              <p className="mt-1.5 font-mono text-[1.25rem] leading-none font-medium tracking-[-0.03em] tabular">
                74<span className="text-[0.75rem] text-muted">/100</span>
              </p>
              <p className="mt-1.5 text-[0.75rem] leading-snug">
                <span className="text-green-dark">Advanced</span>
                <span className="text-muted"> · 6 pts to Premier</span>
              </p>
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

            {/* KPI row: each metric shows its target, status and what hitting it is worth */}
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <Card delay={0.45}>
                <CardLabel>Parts gross profit</CardLabel>
                <Metric value="31.0" unit="%" />
                <ComparisonBar value={31} benchmark={34} max={45} eager delay={0.7} className="mt-4" />
                <TargetRow target="34% by March" status="on" />
                <WorthRow worth="$30,000/yr" note="Top 20%: 38%" />
              </Card>

              <Card delay={0.55}>
                <CardLabel>Online profile accuracy</CardLabel>
                <Metric value="7" unit="/12" />
                <SegmentMeter value={7} total={12} eager delay={0.8} className="mt-4" />
                <TargetRow target="12/12 by January" status="on" />
                <p className="mt-1.5 flex items-center gap-1.5 text-[0.75rem] text-alert">
                  <span className="size-1.5 rounded-full bg-alert" aria-hidden="true" />
                  Five profiles need attention
                </p>
              </Card>

              <Card delay={0.65}>
                <CardLabel>Average cycle time</CardLabel>
                <Metric value="12.4" unit=" days" />
                <ComparisonBar value={12.4} benchmark={10.5} max={16} eager delay={0.9} className="mt-4" />
                <TargetRow target="10.5 days by April" status="behind" />
                <WorthRow worth="$60,000/yr" note="Peers: 9.2 days" />
              </Card>
            </div>

            {/* Chart + value row */}
            <div className="mt-3 grid gap-3 md:grid-cols-[1.45fr_1fr]">
              <Card delay={0.75}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <CardLabel>Technician efficiency</CardLabel>
                    <Metric value="114" unit="%" />
                  </div>
                  <span className="mt-0.5 inline-flex items-center gap-1 rounded-[6px] bg-green-soft px-1.5 py-0.5 font-mono text-[0.6875rem] text-green-dark">
                    On track · 6 pts to go
                  </span>
                </div>
                <TrendChart
                  title="Technician efficiency by month, rising from 94% in June to 114% in December, projected to reach the 120% target by March. Illustrative sample data."
                  actual={efficiency}
                  projection={efficiencyProjection}
                  periods={months}
                  min={88}
                  max={124}
                  yTicks={[90, 100, 110, 120]}
                  unit="%"
                  target={{ value: 120, label: "Target 120% by Mar" }}
                  eager
                  delay={1}
                  className="mt-5 mb-7 h-32 sm:h-36"
                />
                <WorthRow worth="$27,360/yr" note="+20 pts since June" />
              </Card>

              <Card delay={0.85}>
                <CardLabel>What hitting your targets is worth</CardLabel>
                <p className="mt-1.5 font-mono text-[1.75rem] leading-none font-medium tracking-[-0.04em] text-ink tabular">
                  $117,360<span className="text-[0.9375rem] tracking-[-0.02em] text-muted">/yr</span>
                </p>
                <ul className="mt-4 divide-y divide-line text-[0.75rem]">
                  {[
                    ["Parts margin 31% → 34%", "$30,000", "3 pts × $1.0M parts sales"],
                    ["Cycle time 12.4 → 10.5 days", "$60,000", "5 more repairs/mo × $1,000 gross profit, if filled"],
                    ["Tech efficiency 114% → 120%", "$27,360", "38 more billed hours/mo × $60"],
                  ].map(([label, value, math]) => (
                    <li key={label} className="py-2.5 first:pt-0 last:pb-0">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="font-medium text-ink">{label}</span>
                        <span className="font-mono text-green-dark tabular">{value}</span>
                      </span>
                      <span className="mt-0.5 block text-muted">{math}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 border-t border-line pt-3 text-[0.6875rem] leading-snug text-muted">
                  Sample shop: $2.5M revenue. Your numbers come from your own reports.
                </p>
              </Card>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-4 flex justify-center sm:hidden">
        <SampleTag />
      </figcaption>
      <figcaption className="sr-only">
        All figures shown are illustrative sample data for a sample shop with $2.5M revenue: parts gross profit 31.0%
        against a target of 34% (top 20% of peers: 38%), worth $30,000 a year at target; online profile accuracy 7 of 12
        against a target of 12; average cycle time 12.4 days against a target of 10.5 days, worth $60,000 a year;
        technician efficiency 114% against a target of 120%, worth $27,360 a year. Total $117,360 a year.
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

function TargetRow({ target, status }: { target: string; status: "on" | "behind" }) {
  return (
    <div className="mt-3 flex items-center justify-between gap-2 text-[0.75rem]">
      <span className="text-muted">
        Target <span className="font-medium text-ink">{target}</span>
      </span>
      <span
        className={cn(
          "shrink-0 rounded-[4px] px-1.5 py-px font-mono text-[0.625rem]",
          status === "on" ? "bg-green-soft text-green-dark" : "bg-[#FBEDE7] text-alert",
        )}
      >
        {status === "on" ? "On track" : "Behind"}
      </span>
    </div>
  );
}

function WorthRow({ worth, note }: { worth: string; note: string }) {
  return (
    <p className="mt-1.5 flex items-center justify-between gap-2 text-[0.75rem]">
      <span className="text-muted">
        Worth <span className="font-mono font-medium text-green-dark tabular">{worth}</span>
      </span>
      <span className="text-muted">{note}</span>
    </p>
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
