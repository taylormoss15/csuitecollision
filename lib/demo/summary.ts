/**
 * Everything the demo pages show, worked out from the sample job history:
 * the measured scorecard values, monthly trends, and today's work lists.
 */
import { SAMPLE_SHOPS, type SampleShop } from "@/lib/scoring/sample-shops";
import { METRICS } from "@/lib/scoring/config";
import { scoreShop, valueForScore, type ShopValues } from "@/lib/scoring/engine";
import { closeRate, jobMargin, keyToKey, measure, openCredits, partsMargin, promiseHit, sum, supplementRatio, touchTime, unpaid, type MeasuredId } from "./measure";
import { STAGES, asOfDate, dateOf, shopHistory, type Job, type ShopHistory, type StageId } from "./shop-history";

export const demoShop = (id: string) => SAMPLE_SHOPS.find((s) => s.id === id);

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Scorecard values: measured from the jobs where they can answer, typed-in samples for the rest (reviews, books, phones). */
export function demoValues(s: SampleShop): ShopValues {
  const got = measure(shopHistory(s.id), s.profile);
  const out: Record<string, number | null> = { ...(s.values as Record<string, number | null>) };
  for (const [id, v] of Object.entries(got)) if (out[id] != null) out[id] = round1(v);
  return out as ShopValues;
}

/** The sample weekly scores, shifted so the last week equals today's measured score. */
export function demoWeekly(s: SampleShop, values: ShopValues): number[] {
  const now = scoreShop(values).overall;
  if (!s.weekly.length || now == null) return s.weekly;
  const shift = now - s.weekly[s.weekly.length - 1];
  return s.weekly.map((w) => round1(w + shift));
}

/** Money views need parts or accounting connected; a shop without them shows a "connect" note instead. */
export const canSee = (s: SampleShop) => ({ margin: s.connected.includes("partsPlatforms"), receivables: s.connected.includes("accounting") });

/* ------------------------------------------------------------------ 12 months */

export interface MonthPoint {
  /** YYYY-MM */
  month: string;
  label: string;
  /** The month isn't over yet. */
  partial: boolean;
  sales: number;
  cars: number;
  touch: number | null;
  days: number | null;
  close: number | null;
  supplements: number | null;
  partsMargin: number | null;
  jobMargin: number | null;
  promise: number | null;
}

/** Values that earn the top level on a metric, for the dashed line on a chart. */
export const eliteLine = (id: MeasuredId) => round1(valueForScore(90, METRICS.find((m) => m.id === id)!.anchors));

function monthsOf(h: ShopHistory, asOf: string): MonthPoint[] {
  const [y, m] = asOf.split("-").map(Number);
  const offset = (iso: string) => Math.round((Date.parse(iso + "T12:00:00Z") - Date.parse(asOf + "T12:00:00Z")) / 864e5);
  const first = (back: number) => new Date(Date.UTC(y, m - 1 - back, 1)).toISOString().slice(0, 10);
  const monthEnd = offset(first(-1)) - 1;
  return Array.from({ length: 13 }, (_, i) => 12 - i).map((back) => {
    const from = offset(first(back));
    const to = Math.min(0, offset(first(back - 1)) - 1);
    const jobs = h.delivered.filter((j) => j.deliveredOn >= from && j.deliveredOn <= to);
    // Rates on a handful of cars jump around, so early in the month they stay blank.
    const rate = (f: (xs: Job[]) => number) => (jobs.length >= 12 ? round1(f(jobs)) : null);
    const iso = first(back);
    return {
      month: iso.slice(0, 7),
      label: new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }).replace(" ", " ’"),
      partial: back === 0 && monthEnd > 0,
      sales: Math.round(sum(jobs, (j) => j.totalCents) / 100),
      cars: jobs.length,
      touch: rate(touchTime),
      days: rate(keyToKey),
      close: jobs.length >= 12 ? round1(closeRate(h, from - 1, to)) : null,
      supplements: rate(supplementRatio),
      partsMargin: rate(partsMargin),
      jobMargin: rate(jobMargin),
      promise: rate(promiseHit),
    };
  });
}

export interface YearView {
  asOf: string;
  months: MonthPoint[];
  /** The 12 finished months. */
  totals: { sales: number; cars: number; avgRO: number };
  mix: { name: string; dollars: number; share: number }[];
  stages: { name: string; waiting: boolean; days: number }[];
  returns: { reason: string; count: number; dollars: number }[];
  estimators: { name: string; cars: number; avgRO: number; supplements: number; close: number }[];
  payers: { name: string; cars: number; sales: number; supplements: number; daysToPay: number }[];
}

const group = <T,>(xs: T[], key: (x: T) => string) => {
  const m = new Map<string, T[]>();
  for (const x of xs) m.set(key(x), [...(m.get(key(x)) ?? []), x]);
  return [...m];
};

export function yearView(s: SampleShop, now?: Date): YearView {
  const h = shopHistory(s.id);
  const asOf = asOfDate(now);
  const months = monthsOf(h, asOf);
  const full = months.filter((m) => !m.partial).slice(-12);
  const sales = sum(full, (m) => m.sales);
  const cars = sum(full, (m) => m.cars);
  // Everything below the charts covers the last 90 days, the same window most scores use.
  const recent = h.delivered.filter((j) => j.deliveredOn > -90);
  const recentSales = sum(recent, (j) => j.totalCents);
  const mix = (["partsCents", "laborCents", "materialCents", "otherCents"] as const).map((k, i) => {
    const c = sum(recent, (j) => j[k]);
    return { name: ["Parts", "Labor", "Paint and materials", "Sublet and other"][i], dollars: Math.round(c / 100), share: Math.round((c / recentSales) * 100) };
  });
  const paidDays = (jobs: Job[]) => {
    const p = jobs.filter((j) => j.paidOn <= 0);
    return p.length ? Math.round(sum(p, (j) => j.paidOn - j.deliveredOn) / p.length) : 0;
  };
  return {
    asOf,
    months,
    totals: { sales, cars, avgRO: Math.round(sales / Math.max(1, cars)) },
    mix,
    stages: STAGES.map((st) => ({ name: st.name, waiting: st.waiting, days: round1(sum(recent, (j) => j.stageDays[st.id]) / recent.length) })),
    returns: group(recent.flatMap((j) => j.returns), (r) => r.reason)
      .map(([reason, rs]) => ({ reason, count: rs.length, dollars: Math.round(sum(rs, (r) => r.cents) / 100) }))
      .sort((a, b) => b.dollars - a.dollars),
    estimators: group(recent, (j) => j.estimator)
      .map(([name, js]) => {
        const won = js.filter((j) => j.payType === "customer").length;
        const lost = h.unsold.filter((u) => u.estimator === name && u.writtenOn > -90).length;
        return {
          name,
          cars: js.length,
          avgRO: Math.round(sum(js, (j) => j.totalCents) / js.length / 100),
          supplements: round1(supplementRatio(js)),
          close: Math.round((won / Math.max(1, won + lost)) * 100),
        };
      })
      .sort((a, b) => b.supplements - a.supplements),
    payers: group(h.delivered.filter((j) => j.deliveredOn > -180 ), (j) => j.payer)
      .map(([name, js]) => {
        const r = js.filter((j) => j.deliveredOn > -90);
        return {
          name,
          cars: r.length,
          sales: Math.round(sum(r, (j) => j.totalCents) / 100),
          supplements: round1(supplementRatio(r)),
          // Paid jobs from 3 to 6 months back, so slow payers aren't hidden by bills still open.
          daysToPay: paidDays(js.filter((j) => j.deliveredOn <= -90)),
        };
      })
      .sort((a, b) => b.sales - a.sales),
  };
}

/* ------------------------------------------------------------------ today */

/** Days a car can sit in a stage before we call it stuck. */
const STUCK_AFTER = 10;

export interface TodayView {
  asOf: string;
  carsIn: number;
  carsInDollars: number;
  late: number;
  stuckCount: number;
  stuckDollars: number;
  stages: { name: string; waiting: boolean; cars: number; dollars: number }[];
  stuck: { ro: string; vehicle: string; stage: string; daysHere: number; promised: string; dollars: number; owner: string }[];
  receivables: { bucket: string; jobs: number; dollars: number }[];
  receivablesTotal: number;
  creditBalances: { jobs: number; dollars: number };
  oldest: { ro: string; payer: string; dollars: number; days: number }[];
  credits: { ro: string; reason: string; dollars: number; days: number }[];
  creditsTotal: { count: number; dollars: number };
  followUps: { customer: string; vehicle: string; estimator: string; dollars: number; days: number }[];
  followUpTotal: { count: number; dollars: number };
}

/** The stage a car is in on the as-of day, from how long each stage takes. */
function stageNow(j: Job): StageId {
  if (j.stuckIn) return j.stuckIn;
  let t = j.vehicleInOn;
  for (const st of STAGES) {
    t += j.stageDays[st.id];
    if (t > 0) return st.id;
  }
  return "pickup";
}

const WHO: Record<StageId, string> = {
  check_in: "Manager", blueprint: "Estimator", approval: "Estimator", parts: "Parts", body: "Manager", paint: "Manager", reassembly: "Manager", detail: "Manager", pickup: "Front desk",
};

export function todayView(s: SampleShop, now?: Date): TodayView {
  const h = shopHistory(s.id);
  const asOf = asOfDate(now);
  const cars = h.open.map((j) => ({ j, stage: stageNow(j) }));
  const stuck = cars.filter((c) => c.j.stuckIn && -c.j.vehicleInOn > STUCK_AFTER).sort((a, b) => b.j.totalCents - a.j.totalCents);
  const owed = unpaid(h).map((j) => ({ j, days: -j.deliveredOn }));
  const buckets: [string, number, number][] = [["0–30 days", 0, 30], ["31–60 days", 31, 60], ["61–90 days", 61, 90], ["Over 90 days", 91, Infinity]];
  const over = h.delivered.filter((j) => j.creditBalanceCents > 0);
  const credits = openCredits(h).sort((a, b) => a.returnedOn - b.returnedOn);
  const follow = h.unsold.filter((u) => u.writtenOn > -14).sort((a, b) => b.cents - a.cents);
  const dollars = (c: number) => Math.round(c / 100);
  return {
    asOf,
    carsIn: cars.length,
    carsInDollars: dollars(sum(cars, (c) => c.j.totalCents)),
    late: cars.filter((c) => c.j.firstPromiseOn < 0).length,
    stuckCount: stuck.length,
    stuckDollars: dollars(sum(stuck, (c) => c.j.totalCents)),
    stages: STAGES.map((st) => {
      const here = cars.filter((c) => c.stage === st.id);
      return { name: st.name, waiting: st.waiting, cars: here.length, dollars: dollars(sum(here, (c) => c.j.totalCents)) };
    }),
    stuck: stuck.slice(0, 8).map(({ j, stage }) => ({
      ro: j.ro,
      vehicle: j.vehicle,
      stage: STAGES.find((x) => x.id === stage)!.name,
      daysHere: -j.vehicleInOn,
      promised: dateOf(asOf, j.firstPromiseOn),
      dollars: dollars(j.totalCents),
      owner: WHO[stage],
    })),
    receivables: buckets.map(([bucket, a, b]) => {
      const x = owed.filter((o) => o.days >= a && o.days <= b);
      return { bucket, jobs: x.length, dollars: dollars(sum(x, (o) => o.j.totalCents)) };
    }),
    receivablesTotal: dollars(sum(owed, (o) => o.j.totalCents)),
    creditBalances: { jobs: over.length, dollars: dollars(sum(over, (j) => j.creditBalanceCents)) },
    oldest: [...owed].sort((a, b) => b.days - a.days).slice(0, 5).map((o) => ({ ro: o.j.ro, payer: o.j.payer, dollars: dollars(o.j.totalCents), days: o.days })),
    credits: credits.slice(0, 6).map((c) => ({ ro: c.job.ro, reason: c.reason, dollars: dollars(c.cents), days: -c.returnedOn })),
    creditsTotal: { count: credits.length, dollars: dollars(sum(credits, (c) => c.cents)) },
    followUps: follow.slice(0, 6).map((u) => ({ customer: u.customer, vehicle: u.vehicle, estimator: u.estimator, dollars: dollars(u.cents), days: -u.writtenOn })),
    followUpTotal: { count: follow.length, dollars: dollars(sum(follow, (u) => u.cents)) },
  };
}
