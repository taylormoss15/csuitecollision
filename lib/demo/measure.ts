/**
 * Works metric values out from jobs, using the formulas written in
 * lib/scoring/config.ts. Shared by the demo's calibration, its scorecard and
 * its monthly charts, so all three always agree.
 */
import type { Job, ShopHistory } from "./shop-history";

/** Metrics the sample job history can answer. */
export type MeasuredId =
  | "touch_time" | "key_to_key_days" | "wip_ratio" | "parts_gp_pct" | "labor_gp_pct" | "dso_days" | "billing_leakage_pct"
  | "credits_over_30_pct" | "parts_accuracy_pct" | "supplement_ratio_pct" | "post_production_supp_pct" | "close_rate_pct"
  | "promise_hit_pct" | "calibration_capture_pct" | "scan_rate_pct";

export const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0);
const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0);
const share = <T,>(xs: T[], f: (x: T) => boolean) => pct(xs.filter(f).length, xs.length);

/** Severity bands (labor hours) and the standard mix key-to-key is weighted to. */
const BANDS: [number, number][] = [[10, 0.38], [20, 0.32], [40, 0.24], [Infinity, 0.06]];

export function keyToKey(jobs: Job[]): number {
  let total = 0;
  let weight = 0;
  let from = 0;
  for (const [to, mix] of BANDS) {
    const band = jobs.filter((j) => j.laborHours >= from && j.laborHours < to);
    if (band.length) {
      total += mix * (sum(band, (j) => j.deliveredOn - j.vehicleInOn) / band.length);
      weight += mix;
    }
    from = to;
  }
  return weight ? total / weight : 0;
}

export const touchTime = (jobs: Job[]) => sum(jobs, (j) => j.laborHours) / Math.max(1, sum(jobs, (j) => j.productionDays));

/** Late dollars after the blueprint, with each job's share capped at the 95th percentile. */
export function supplementRatio(jobs: Job[]): number {
  if (!jobs.length) return 0;
  const added = jobs.map((j) => j.totalCents - j.blueprintCents).sort((a, b) => a - b);
  const cap = added[Math.floor(added.length * 0.95)] ?? Infinity;
  return pct(sum(jobs, (j) => Math.min(cap, j.totalCents - j.blueprintCents)), sum(jobs, (j) => j.totalCents));
}
export const partsMargin = (jobs: Job[]) => pct(sum(jobs, (j) => j.partsCents - j.partsCostCents), sum(jobs, (j) => j.partsCents));
export const laborMargin = (jobs: Job[]) => pct(sum(jobs, (j) => j.laborCents - j.laborCostCents), sum(jobs, (j) => j.laborCents));
export const jobMargin = (jobs: Job[]) =>
  pct(sum(jobs, (j) => j.totalCents - j.partsCostCents - j.laborCostCents - j.otherCostCents), sum(jobs, (j) => j.totalCents));
export const promiseHit = (jobs: Job[]) => share(jobs, (j) => j.deliveredOn <= j.firstPromiseOn);
export const scanRate = (jobs: Job[]) => share(jobs, (j) => j.scanned);

/** Customer-pay close rate for estimates written between two day offsets. */
export function closeRate(h: ShopHistory, from: number, to: number): number {
  const inside = (d: number) => d > from && d <= to;
  const won = [...h.delivered, ...h.open].filter((j) => j.payType === "customer" && !j.stuckIn && inside(j.vehicleInOn)).length;
  return pct(won, won + h.unsold.filter((u) => inside(u.writtenOn)).length);
}

export const unpaid = (h: ShopHistory) => h.delivered.filter((j) => j.paidOn > 0);
export const openCredits = (h: ShopHistory) =>
  [...h.delivered, ...h.open].flatMap((j) => j.returns.filter((r) => r.returnedOn <= 0 && r.creditedOn == null && r.returnedOn > -150).map((r) => ({ ...r, job: j })));

export function measure(h: ShopHistory, profile: { monthlyROs: number }): Record<MeasuredId, number> {
  const last = (days: number) => h.delivered.filter((j) => j.deliveredOn > -days);
  const d30 = last(30);
  const d90 = last(90);
  const sales90 = sum(d90, (j) => j.totalCents);
  const cal = d90.filter((j) => j.calibrationNeeded);
  return {
    touch_time: touchTime(d30),
    key_to_key_days: keyToKey(d30),
    wip_ratio: h.open.length / ((profile.monthlyROs * 12) / 260),
    parts_gp_pct: partsMargin(d90),
    labor_gp_pct: laborMargin(d90),
    dso_days: (sum(unpaid(h), (j) => j.totalCents) / sales90) * 90,
    billing_leakage_pct: pct(sum(d90, (j) => j.shortPaidCents), sales90),
    credits_over_30_pct: pct(sum(openCredits(h).filter((r) => r.returnedOn < -30), (r) => r.cents), sum(d30, (j) => j.partsCostCents)),
    parts_accuracy_pct: share(d30, (j) => !j.returns.length),
    supplement_ratio_pct: supplementRatio(d90),
    post_production_supp_pct: share(d90, (j) => j.lateSupplement),
    close_rate_pct: closeRate(h, -90, 0),
    promise_hit_pct: promiseHit(d90),
    calibration_capture_pct: pct(cal.filter((j) => j.calibrationBilled).length, cal.length),
    scan_rate_pct: scanRate(d90),
  };
}
