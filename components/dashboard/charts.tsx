"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useId, useRef } from "react";
import { cn } from "@/lib/cn";

const ease = [0.25, 1, 0.5, 1] as const;

/** Triggers once when the element scrolls into view (or immediately if `eager`). */
export function useEnter<T extends Element>(eager = false) {
  const ref = useRef<T>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  return [ref, eager || inView] as const;
}

/* -------------------------------------------------------------------------- */
/* Line + area chart                                                          */
/* -------------------------------------------------------------------------- */

type TrendChartProps = {
  /** Actual values, one per period, oldest first. */
  actual: number[];
  /** Projected values continuing after the last actual point (drawn dashed). */
  projection?: number[];
  /** One label per period (actual + projection), e.g. months. */
  periods: string[];
  min: number;
  max: number;
  yTicks: number[];
  /** Suffix for y-axis labels, e.g. "%" or "d". */
  unit?: string;
  target?: { value: number; label: string; align?: "left" | "right" };
  title: string;
  className?: string;
  eager?: boolean;
  delay?: number;
  tone?: "light" | "dark";
};

/**
 * Time-series chart with a labelled y axis, period labels on the x axis,
 * an optional target line and a dashed projection toward the target.
 * The SVG stretches to its container while strokes stay crisp; all text is HTML.
 */
export function TrendChart({
  actual,
  projection = [],
  periods,
  min,
  max,
  yTicks,
  unit = "",
  target,
  title,
  className,
  eager,
  delay = 0,
  tone = "light",
}: TrendChartProps) {
  const [ref, entered] = useEnter<HTMLDivElement>(eager);
  const reduce = useReducedMotion();
  const titleId = useId();
  const W = 100;
  const H = 100;
  const total = actual.length + projection.length;
  const x = (i: number) => (i / (total - 1)) * W;
  const y = (v: number) => H - ((v - min) / (max - min)) * H;
  const show = entered || reduce;
  const dark = tone === "dark";

  const curve = (pts: Array<[number, number]>) =>
    pts
      .map(([i, v], k) => {
        if (k === 0) return `M ${x(i)} ${y(v)}`;
        const [pi, pv] = pts[k - 1];
        const cx = (x(pi) + x(i)) / 2;
        return `C ${cx} ${y(pv)}, ${cx} ${y(v)}, ${x(i)} ${y(v)}`;
      })
      .join(" ");

  const actualPts = actual.map((v, i) => [i, v] as [number, number]);
  const lastIdx = actual.length - 1;
  const line = curve(actualPts);
  const area = `${line} L ${x(lastIdx)} ${H} L 0 ${H} Z`;
  const proj = projection.length
    ? curve([[lastIdx, actual[lastIdx]], ...projection.map((v, k) => [lastIdx + 1 + k, v] as [number, number])])
    : "";
  const muted = dark ? "text-muted-dark" : "text-muted";

  return (
    <div ref={ref} className={cn("grid grid-cols-[2.25rem_1fr] gap-x-2", className)}>
      {/* Y axis */}
      <div aria-hidden="true" className={cn("relative font-mono text-[0.625rem]", muted)}>
        {yTicks.map((t) => (
          <span key={t} className="absolute right-0 -translate-y-1/2 tabular" style={{ top: `${y(t)}%` }}>
            {t}
            {unit}
          </span>
        ))}
      </div>

      <div className="relative h-full">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          role="img"
          aria-labelledby={titleId}
        >
          <title id={titleId}>{title}</title>
          {yTicks.map((t) => (
            <line
              key={t}
              x1="0"
              x2={W}
              y1={y(t)}
              y2={y(t)}
              stroke={dark ? "#2A2D2A" : "#EEF0EC"}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {/* "Now" divider between actual and projected */}
          {projection.length > 0 && (
            <line
              x1={x(lastIdx)}
              x2={x(lastIdx)}
              y1="0"
              y2={H}
              stroke={dark ? "#3C403B" : "#E4E7E1"}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          )}
          {target && (
            <line
              x1="0"
              x2={W}
              y1={y(target.value)}
              y2={y(target.value)}
              stroke={dark ? "#A3F550" : "#306B20"}
              strokeWidth="1"
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <motion.path
            d={area}
            fill="#A3F550"
            initial={{ opacity: 0 }}
            animate={{ opacity: show ? (dark ? 0.14 : 0.22) : 0 }}
            transition={{ duration: 1, delay: delay + 0.5, ease }}
          />
          <motion.path
            d={line}
            fill="none"
            stroke={dark ? "#A3F550" : "#4F9A2E"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={{ pathLength: show ? 1 : 0 }}
            transition={{ duration: 1.2, delay, ease }}
          />
          {proj && (
            <motion.path
              d={proj}
              fill="none"
              stroke={dark ? "#A3F550" : "#4F9A2E"}
              strokeWidth="2"
              strokeDasharray="2 5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={{ opacity: 0 }}
              animate={{ opacity: show ? 0.9 : 0 }}
              transition={{ duration: 0.6, delay: delay + 1.2, ease }}
            />
          )}
        </svg>

        {/* Current value marker */}
        <motion.span
          aria-hidden="true"
          className={cn(
            "absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-[3px]",
            dark ? "bg-green ring-ink-2" : "bg-ink ring-white",
          )}
          style={{ left: `${x(lastIdx)}%`, top: `${y(actual[lastIdx])}%` }}
          initial={{ opacity: 0, scale: reduce ? 1 : 0.4 }}
          animate={{ opacity: show ? 1 : 0, scale: show ? 1 : 0.4 }}
          transition={{ duration: 0.4, delay: delay + 1.1, ease }}
        />

        {target && (
          <span
            className={cn(
              "absolute -translate-y-[calc(100%+3px)] font-mono text-[0.625rem]",
              target.align === "left" ? "left-1" : "right-0",
              dark ? "text-green" : "text-green-dark",
            )}
            style={{ top: `${y(target.value)}%` }}
          >
            {target.label}
          </span>
        )}

        {/* X axis */}
        <div aria-hidden="true" className={cn("absolute inset-x-0 top-full mt-2 h-4 font-mono text-[0.625rem]", muted)}>
          {periods.map((p, i) => (
            <span
              key={p + i}
              className={cn(
                "absolute whitespace-nowrap",
                i === 0 ? "" : i === total - 1 ? "-translate-x-full" : "-translate-x-1/2",
                i === lastIdx && projection.length > 0 && (dark ? "text-white" : "text-ink"),
              )}
              style={{ left: `${x(i)}%` }}
            >
              {p}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Comparison bar: your value vs. a benchmark marker                          */
/* -------------------------------------------------------------------------- */

export function ComparisonBar({
  value,
  benchmark,
  max,
  eager,
  delay = 0,
  tone = "light",
  className,
}: {
  value: number;
  benchmark: number;
  max: number;
  eager?: boolean;
  delay?: number;
  tone?: "light" | "dark";
  className?: string;
}) {
  const [ref, entered] = useEnter<HTMLDivElement>(eager);
  const reduce = useReducedMotion();
  const show = entered || reduce;
  const v = (value / max) * 100;
  const b = (benchmark / max) * 100;
  const lo = Math.min(v, b);
  const hi = Math.max(v, b);

  return (
    <div ref={ref} aria-hidden="true" className={cn("relative h-2", className)}>
      <div className={cn("absolute inset-0 rounded-[3px]", tone === "dark" ? "bg-ink-3" : "bg-mist")} />
      {/* The gap to the benchmark, always shown in green as the opportunity. */}
      <motion.div
        className="absolute inset-y-0 bg-green"
        style={{ left: `${lo}%` }}
        initial={{ width: 0, opacity: 0 }}
        animate={{ width: show ? `${hi - lo}%` : 0, opacity: show ? 1 : 0 }}
        transition={{ duration: 0.7, delay: delay + 0.9, ease }}
      />
      <motion.div
        className={cn("absolute inset-y-0 left-0 rounded-l-[3px]", tone === "dark" ? "bg-white" : "bg-ink")}
        initial={{ width: reduce ? `${lo}%` : 0 }}
        animate={{ width: show ? `${lo}%` : 0 }}
        transition={{ duration: 1, delay, ease }}
      />
      <div
        className={cn("absolute -inset-y-1 w-[2px] rounded-full", tone === "dark" ? "bg-white" : "bg-ink")}
        style={{ left: `calc(${b}% - 1px)` }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Segment meter: n of total                                                  */
/* -------------------------------------------------------------------------- */

export function SegmentMeter({
  value,
  total,
  eager,
  delay = 0,
  className,
}: {
  value: number;
  total: number;
  eager?: boolean;
  delay?: number;
  className?: string;
}) {
  const [ref, entered] = useEnter<HTMLDivElement>(eager);
  const reduce = useReducedMotion();
  const show = entered || reduce;
  return (
    <div ref={ref} aria-hidden="true" className={cn("flex gap-1", className)}>
      {Array.from({ length: total }, (_, i) => {
        const ok = i < value;
        return (
          <motion.span
            key={i}
            className={cn("h-2 flex-1 rounded-[2px]", ok ? "bg-ink" : "bg-[#F2D9CF]")}
            initial={{ opacity: reduce ? 1 : 0, scaleY: reduce ? 1 : 0.4 }}
            animate={{ opacity: show ? 1 : 0, scaleY: show ? 1 : 0.4 }}
            transition={{ duration: 0.35, delay: delay + i * 0.04, ease }}
          />
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Horizontal value bar                                                        */
/* -------------------------------------------------------------------------- */

export function ValueBar({
  value,
  max,
  eager,
  delay = 0,
  className,
  barClassName = "bg-ink",
}: {
  value: number;
  max: number;
  eager?: boolean;
  delay?: number;
  className?: string;
  barClassName?: string;
}) {
  const [ref, entered] = useEnter<HTMLDivElement>(eager);
  const reduce = useReducedMotion();
  const show = entered || reduce;
  return (
    <div ref={ref} aria-hidden="true" className={cn("relative h-1.5 overflow-hidden rounded-[3px] bg-mist", className)}>
      <motion.div
        className={cn("absolute inset-y-0 left-0 rounded-[3px]", barClassName)}
        initial={{ width: reduce ? `${(value / max) * 100}%` : 0 }}
        animate={{ width: show ? `${(value / max) * 100}%` : 0 }}
        transition={{ duration: 0.9, delay, ease }}
      />
    </div>
  );
}
