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

type AreaLineProps = {
  data: number[];
  min: number;
  max: number;
  reference?: { value: number; label: string };
  labels?: string[];
  className?: string;
  eager?: boolean;
  delay?: number;
  tone?: "light" | "dark";
  title: string;
};

/**
 * A refined single-series chart. The SVG stretches to its container while
 * strokes stay crisp (non-scaling-stroke); labels are HTML for sharp text.
 */
export function AreaLine({
  data,
  min,
  max,
  reference,
  labels,
  className,
  eager,
  delay = 0,
  tone = "light",
  title,
}: AreaLineProps) {
  const [ref, entered] = useEnter<HTMLDivElement>(eager);
  const reduce = useReducedMotion();
  const titleId = useId();
  const W = 100;
  const H = 100;
  const x = (i: number) => (i / (data.length - 1)) * W;
  const y = (v: number) => H - ((v - min) / (max - min)) * H;

  // Smooth monotone-ish curve using cubic segments with horizontal tangents.
  const line = data
    .map((v, i) => {
      if (i === 0) return `M ${x(i)} ${y(v)}`;
      const px = x(i - 1);
      const py = y(data[i - 1]);
      const cx = (px + x(i)) / 2;
      return `C ${cx} ${py}, ${cx} ${y(v)}, ${x(i)} ${y(v)}`;
    })
    .join(" ");
  const area = `${line} L ${W} ${H} L 0 ${H} Z`;
  const last = data[data.length - 1];
  const show = entered || reduce;

  return (
    <div ref={ref} className={cn("relative", className)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
        role="img"
        aria-labelledby={titleId}
      >
        <title id={titleId}>{title}</title>
        {[0.25, 0.5, 0.75].map((t) => (
          <line
            key={t}
            x1="0"
            x2={W}
            y1={H * t}
            y2={H * t}
            stroke={tone === "dark" ? "#2A2D2A" : "#EEF0EC"}
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {reference && (
          <line
            x1="0"
            x2={W}
            y1={y(reference.value)}
            y2={y(reference.value)}
            stroke={tone === "dark" ? "#5C625B" : "#B9BFB5"}
            strokeWidth="1"
            strokeDasharray="3 4"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <motion.path
          d={area}
          fill="#A3F550"
          initial={{ opacity: 0 }}
          animate={{ opacity: show ? (tone === "dark" ? 0.14 : 0.22) : 0 }}
          transition={{ duration: 1, delay: delay + 0.5, ease }}
        />
        <motion.path
          d={line}
          fill="none"
          stroke={tone === "dark" ? "#A3F550" : "#4F9A2E"}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: show ? 1 : 0 }}
          transition={{ duration: 1.4, delay, ease }}
        />
      </svg>

      {/* End-point marker in HTML so it stays perfectly round. */}
      <motion.span
        aria-hidden="true"
        className={cn(
          "absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-[3px]",
          tone === "dark" ? "bg-green ring-ink-2" : "bg-ink ring-white",
        )}
        style={{ left: "100%", top: `${y(last)}%` }}
        initial={{ opacity: 0, scale: reduce ? 1 : 0.4 }}
        animate={{ opacity: show ? 1 : 0, scale: show ? 1 : 0.4 }}
        transition={{ duration: 0.4, delay: delay + 1.2, ease }}
      />

      {reference && (
        <span
          className={cn(
            "absolute left-0 -translate-y-[calc(100%+4px)] font-mono text-[0.625rem]",
            tone === "dark" ? "text-muted-dark" : "text-muted",
          )}
          style={{ top: `${y(reference.value)}%` }}
        >
          {reference.label}
        </span>
      )}

      {labels && (
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-x-0 top-full mt-2.5 flex justify-between font-mono text-[0.625rem]",
            tone === "dark" ? "text-muted-dark" : "text-muted",
          )}
        >
          {labels.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </div>
      )}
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
