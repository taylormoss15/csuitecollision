"use client";
import { useState } from "react";
import { cn } from "@/lib/cn";

export type ChartUnit = "money" | "count" | "%" | "days" | "hrs";
export const fmtUnit = (v: number, u: ChartUnit) =>
  u === "money" ? `$${Math.round(v).toLocaleString("en-US")}` : u === "count" ? v.toLocaleString("en-US") : u === "%" ? `${v}%` : `${v} ${u}`;
const short = (v: number, u: ChartUnit) => (u === "money" && v >= 1000 ? `$${Math.round(v / 1000)}k` : u === "%" ? `${v}%` : String(v));

export interface MonthDatum {
  label: string;
  value: number | null;
  partial?: boolean;
}

/** A round step that gives about three gridlines. */
function niceStep(range: number) {
  const raw = range / 3;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= raw)!;
}

/**
 * One measure by month: bars for totals, a line for rates. Pointing at a
 * month shows its value; the page lists the same numbers in a table.
 */
export function MonthChart({ title, data, unit, kind, elite }: { title: string; data: MonthDatum[]; unit: ChartUnit; kind: "bar" | "line"; elite?: number }) {
  const [on, setOn] = useState<number | null>(null);
  const vals = [...data.flatMap((d) => (d.value == null ? [] : [d.value])), ...(elite == null ? [] : [elite])];
  const W = 480, H = 170, L = 52, R = 10, T = 14, B = 24;
  const top = Math.max(...vals);
  const low = kind === "bar" ? 0 : Math.min(...vals);
  const pad = kind === "bar" ? 0 : Math.max((top - low) * 0.25, top * 0.03);
  const step = niceStep(top + pad - Math.max(0, low - pad));
  const min = Math.max(0, Math.floor((low - pad) / step) * step);
  const max = Math.ceil((top + pad * 0.5) / step) * step;
  const slot = (W - L - R) / data.length;
  const x = (i: number) => L + slot * (i + 0.5);
  const y = (v: number) => T + ((max - v) / (max - min)) * (H - T - B);
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => Math.round((min + i * step) * 100) / 100);
  const pts = data.flatMap((d, i) => (d.value == null ? [] : [{ i, v: d.value }]));
  const last = pts[pts.length - 1];
  // Label the Elite line at whichever end the data is farther from.
  const gap = (v: number) => Math.abs(v - (elite ?? 0));
  const eliteLeft = pts.length > 0 && gap(pts[0].v) > gap(last.v);
  const hit = on == null ? null : data[on];
  const w = Math.min(24, slot - 6);
  const bar = (i: number, v: number) => {
    const h = Math.max(1, y(min) - y(v));
    const r = Math.min(4, h);
    return `M${x(i) - w / 2},${y(min)} v${-(h - r)} q0,${-r} ${r},${-r} h${w - 2 * r} q${r},0 ${r},${r} v${h - r} z`;
  };
  return (
    <figure className="relative" onPointerLeave={() => setOn(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="img" aria-label={`${title} by month: ${data[0].label} ${data[0].value == null ? "not enough cars" : fmtUnit(data[0].value, unit)}, latest ${last ? fmtUnit(last.v, unit) : "not enough cars"}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="stroke-line" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" className="text-[12px] max-sm:text-[18px] tabular fill-muted">
              {short(t, unit)}
            </text>
          </g>
        ))}
        {elite != null && (
          <g>
            <line x1={L} x2={W - R} y1={y(elite)} y2={y(elite)} className="stroke-muted" strokeDasharray="5 4" />
            <text x={eliteLeft ? L : W - R} y={y(elite) - 5} textAnchor={eliteLeft ? "start" : "end"} className="text-[12px] max-sm:text-[18px] fill-muted" stroke="#fff" strokeWidth="4" paintOrder="stroke">
              Elite {short(elite, unit)}
            </text>
          </g>
        )}
        {on != null && kind === "line" && <line x1={x(on)} x2={x(on)} y1={T} y2={y(min)} className="stroke-line-strong" />}
        {kind === "bar"
          ? pts.map((p) => <path key={p.i} d={bar(p.i, p.v)} className={cn(data[p.i].partial ? "fill-green-soft stroke-green-dark" : "fill-green-dark", on != null && on !== p.i && "opacity-60")} />)
          : (
            <>
              <polyline points={pts.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")} fill="none" className="stroke-green-dark" strokeWidth="2" strokeLinejoin="round" />
              {last && <circle cx={x(last.i)} cy={y(last.v)} r="4" className="fill-green-dark stroke-white" strokeWidth="2" />}
              {on != null && hit?.value != null && <circle cx={x(on)} cy={y(hit.value)} r="5" className="fill-green-dark stroke-white" strokeWidth="2" />}
            </>
          )}
        {data.map((d, i) =>
          i % 3 === 0 ? (
            <text key={i} x={x(i)} y={H - 5} textAnchor="middle" className="text-[12px] max-sm:text-[18px] fill-muted">
              {d.label}
            </text>
          ) : null,
        )}
        {data.map((d, i) => (
          <rect key={i} x={L + slot * i} y={0} width={slot} height={H} fill="transparent" onPointerEnter={() => setOn(i)} onPointerDown={() => setOn(i)} />
        ))}
      </svg>
      {hit && on != null && (
        <div
          className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-control bg-ink px-2.5 py-1.5 text-sm text-white"
          style={{ left: `${(x(on) / W) * 100}%`, transform: `translateX(${on > data.length / 2 ? "-100%" : "0"})` }}
        >
          <b className="tabular font-medium">{hit.value == null ? "Too few cars yet" : fmtUnit(hit.value, unit)}</b>{" "}
          <span className="text-muted-dark">
            {hit.label}
            {hit.partial ? " so far" : ""}
          </span>
        </div>
      )}
    </figure>
  );
}
