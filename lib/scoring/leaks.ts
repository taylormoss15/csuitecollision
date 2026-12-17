/**
 * Leak model v0: rough monthly dollars a shop leaves on the table per metric.
 * Same formulas as the clickable preview, now in one place so the wizard,
 * targets and (later) the scoreboard agree. Every assumption is a named
 * constant; Mike and Taylor should tune them. Output is labelled as an estimate.
 *
 * A leak is a function of the metric's value, so the dollars a target is worth
 * = leak(from) − leak(to).
 */
import { LEVELS, METRICS, type Role } from "./config";
import { levelThresholds, scoreMetric } from "./engine";

export const LEAK_MODEL_VERSION = 1;

export interface ShopProfile {
  monthlyROs: number;
  avgRO: number; // dollars per repair order
  /** Average missed $ per RO found by the estimate checker. */
  missedPerRO: number;
}

const A = {
  partsShareOfSales: 0.45,
  partsGpGood: 32,
  suppGood: 5,
  suppCostShare: 0.25, // share of late-supplement dollars that turn into stalled-car cost
  touchGood: 3.5,
  laborShareOfSales: 0.35,
  laborMargin: 0.6,
  touchCapture: 0.25, // share of freed capacity the shop can actually sell
  billingGood: 0.5,
  calibGood: 95,
  calibShareOfROs: 0.3,
  calibValue: 250,
  promiseGood: 95,
  postProdGood: 10,
  postProdStallCost: 120, // rental and idle-bay cost of a car stalled by a late supplement
  promiseMissCost: 150, // rental days, storage, lost referral per missed promise
};

export interface LeakModel {
  id: string;
  metricId: string;
  name: string;
  owner: Role;
  ownerLabel: string;
  /** `measured` is the shop's current value for the metric (some models scale from it). */
  monthly: (value: number, p: ShopProfile, measured: number) => number;
}

const sales = (p: ShopProfile) => p.monthlyROs * p.avgRO;
const pos = (n: number) => Math.max(0, n);

export const LEAKS: LeakModel[] = [
  {
    id: "parts_margin",
    metricId: "parts_gp_pct",
    name: `Parts margin below ${A.partsGpGood}%`,
    owner: "parts",
    ownerLabel: "Parts",
    monthly: (v, p) => (pos(A.partsGpGood - v) / 100) * A.partsShareOfSales * sales(p),
  },
  {
    id: "missed_operations",
    metricId: "leakage_capture_pct",
    name: "Required operations left off estimates",
    owner: "estimator",
    ownerLabel: "Estimators",
    // At the measured capture rate this equals the checker's missed $/RO × ROs;
    // it scales with the share of required operations still not captured.
    monthly: (v, p, measured) => p.missedPerRO * p.monthlyROs * (pos(100 - v) / Math.max(1, 100 - measured)),
  },
  {
    id: "late_supplements",
    metricId: "supplement_ratio_pct",
    name: "Supplements after the blueprint stalling cars",
    owner: "estimator",
    ownerLabel: "Estimators",
    monthly: (v, p) => (pos(v - A.suppGood) / 100) * sales(p) * A.suppCostShare,
  },
  {
    id: "post_production_supplements",
    metricId: "post_production_supp_pct",
    name: "Cars stalled by supplements after production starts",
    owner: "estimator",
    ownerLabel: "Estimators",
    monthly: (v, p) => (pos(v - A.postProdGood) / 100) * p.monthlyROs * A.postProdStallCost,
  },
  {
    id: "touch_time",
    metricId: "touch_time",
    name: "Low touch time (capacity you can't sell)",
    owner: "manager",
    ownerLabel: "Manager",
    monthly: (v, p) => (pos(A.touchGood - v) / Math.max(v, 0.5)) * sales(p) * A.laborShareOfSales * A.laborMargin * A.touchCapture,
  },
  {
    id: "billing",
    metricId: "billing_leakage_pct",
    name: "Short-pays and unbilled supplements",
    owner: "owner",
    ownerLabel: "Owner",
    monthly: (v, p) => (pos(v - A.billingGood) / 100) * sales(p),
  },
  {
    id: "calibrations",
    metricId: "calibration_capture_pct",
    name: "Calibrations required but not billed",
    owner: "estimator",
    ownerLabel: "Estimators",
    monthly: (v, p) => (pos(A.calibGood - v) / 100) * p.monthlyROs * A.calibShareOfROs * A.calibValue,
  },
  {
    id: "promise_date",
    metricId: "promise_hit_pct",
    name: "Missed promise dates (rentals, storage, referrals)",
    owner: "manager",
    ownerLabel: "Manager",
    monthly: (v, p) => (pos(A.promiseGood - v) / 100) * p.monthlyROs * A.promiseMissCost,
  },
];

export interface LeakResult {
  id: string;
  metricId: string;
  name: string;
  ownerLabel: string;
  monthly: number;
}

/** Leaks for the metrics we have values for, biggest first. Zero-dollar leaks are dropped. */
export function leaksFor(values: Partial<Record<string, number | null>>, profile: ShopProfile): LeakResult[] {
  return LEAKS.flatMap((l) => {
    const v = values[l.metricId];
    if (v == null) return [];
    const monthly = Math.round(l.monthly(v, profile, v));
    return monthly > 0 ? [{ id: l.id, metricId: l.metricId, name: l.name, ownerLabel: l.ownerLabel, monthly }] : [];
  }).sort((a, b) => b.monthly - a.monthly);
}

/** True when the money model can price a move on this metric. */
export function hasLeakModel(metricId: string): boolean {
  return LEAKS.some((x) => x.metricId === metricId);
}

/** Dollars a month a move from `from` to `to` is worth under the leak model. */
export function targetValue(metricId: string, from: number, to: number, profile: ShopProfile): number {
  const l = LEAKS.find((x) => x.metricId === metricId);
  if (!l) return 0;
  return Math.max(0, Math.round(l.monthly(from, profile, from) - l.monthly(to, profile, from)));
}

/** One rung on the way to fixing a metric: reach `to` (the line for `level`) and recover `monthly` $/mo vs today. */
export interface MetricStep {
  level: string;
  to: number;
  /** Dollars a month recovered vs today; null when the metric has no leak model. */
  monthly: number | null;
}

/**
 * The level lines above a metric's current value, next level first, each with
 * the dollars a month it is worth. Stops once the leak is fully closed, so a
 * shop sees "24% → 25% is worth $1.6k" before "→ 32% is worth $12.6k".
 */
export function metricSteps(metricId: string, value: number, profile: ShopProfile | null): MetricStep[] {
  const m = METRICS.find((x) => x.id === metricId);
  if (!m) return [];
  const score = scoreMetric(value, m.anchors);
  const leak = LEAKS.find((l) => l.metricId === metricId);
  const better = levelThresholds(m)
    .filter((t) => (LEVELS.find((l) => l.name === t.level)!.min > score))
    .reverse(); // next level first
  const out: MetricStep[] = [];
  let last = -1;
  for (const t of better) {
    const to = Math.round(t.value * 10) / 10;
    if (!leak || !profile) {
      out.push({ level: t.level, to, monthly: null });
      continue;
    }
    const monthly = targetValue(metricId, value, to, profile);
    if (monthly <= last) break; // leak already closed at the previous rung
    out.push({ level: t.level, to, monthly });
    last = monthly;
  }
  return out;
}

/** Monthly sales the leak model assumes for a shop. */
export const monthlySales = sales;
