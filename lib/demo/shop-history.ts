/**
 * Made-up job history for the sample shops: about 13 months of repair orders,
 * estimates, parts returns and payments, so the demo can show trends and work
 * lists instead of typed-in numbers. Nothing here comes from a real shop.
 *
 * How it stays in step with the scorecard: each shop's metric values in
 * lib/scoring/sample-shops.ts are the goal. tuneKnobs() generates the jobs,
 * measures them (lib/demo/measure.ts) and nudges the knobs until the last
 * 30 / 90 days land on that goal. The result is saved in knobs.json, so a page
 * view only generates once; "npm run demo:tune" rewrites it.
 *
 * Everything is placed in work days counted back from the latest Friday, so
 * the results never drift: only the calendar dates move as time passes.
 * Money is integer cents; field names follow repair_order in db/migrations.
 */
import { SAMPLE_SHOPS, type SampleShop } from "@/lib/scoring/sample-shops";
import KNOBS from "./knobs.json";
import { measure, type MeasuredId } from "./measure";

export const STAGES = [
  { id: "check_in", name: "Check-in and teardown", waiting: false },
  { id: "blueprint", name: "Blueprint", waiting: false },
  { id: "approval", name: "Waiting on insurer approval", waiting: true },
  { id: "parts", name: "Waiting on parts", waiting: true },
  { id: "body", name: "Body and mechanical", waiting: false },
  { id: "paint", name: "Paint", waiting: false },
  { id: "reassembly", name: "Reassembly", waiting: false },
  { id: "detail", name: "Detail and final check", waiting: false },
  { id: "pickup", name: "Waiting on customer pickup", waiting: true },
] as const;
export type StageId = (typeof STAGES)[number]["id"];

export interface PartReturn {
  reason: string;
  cents: number;
  returnedOn: number;
  /** null = the vendor still owes it. */
  creditedOn: number | null;
}

/** One repair order. Every "On" field is a calendar-day offset from the as-of Friday (0); negative is the past. */
export interface Job {
  ro: string;
  vehicle: string;
  payer: string;
  payType: "insurer" | "customer" | "dealer";
  estimator: string;
  laborHours: number;
  partsCents: number;
  laborCents: number;
  materialCents: number;
  otherCents: number;
  totalCents: number;
  partsCostCents: number;
  laborCostCents: number;
  otherCostCents: number;
  vehicleInOn: number;
  productionStartOn: number;
  completeOn: number;
  deliveredOn: number;
  firstPromiseOn: number;
  /** Work days from production start to complete, counting both. */
  productionDays: number;
  firstEstimateCents: number;
  blueprintCents: number;
  /** Any supplement dated after production started. */
  lateSupplement: boolean;
  stageDays: Record<StageId, number>;
  scanned: boolean;
  calibrationNeeded: boolean;
  calibrationBilled: boolean;
  returns: PartReturn[];
  paidOn: number;
  shortPaidCents: number;
  /** Paid more than billed and not sorted out yet. */
  creditBalanceCents: number;
  /** Set on cars still here well past normal: the stage they are stuck in. */
  stuckIn: StageId | null;
}

export interface UnsoldEstimate {
  customer: string;
  vehicle: string;
  estimator: string;
  cents: number;
  writtenOn: number;
}

export interface ShopHistory {
  /** Delivered jobs, oldest first. */
  delivered: Job[];
  /** Cars in the shop on the as-of day. */
  open: Job[];
  unsold: UnsoldEstimate[];
}

/* ------------------------------------------------------------------ each shop's story */

interface Story {
  meanHours: number;
  estimators: string[];
  /** Metric values a year ago; anything left out held steady all year. */
  yearAgo: Partial<Record<MeasuredId, number>>;
  /** Weeks ago (from, to) with a different pace: volume and days multipliers. */
  spells: { from: number; to: number; volume: number; days: number }[];
  volumeYearAgo: number;
}

const STORY: Record<string, Story> = {
  // Margin slipped while cars sped up a little; a storm slowed three weeks this fall.
  ridgeline: {
    meanHours: 16,
    estimators: ["Sam", "Dana", "Luis"],
    yearAgo: { parts_gp_pct: 27, touch_time: 2.3, key_to_key_days: 12.4, close_rate_pct: 43, supplement_ratio_pct: 18.5, promise_hit_pct: 66, dso_days: 24 },
    spells: [{ from: 7, to: 5, volume: 0.65, days: 1.3 }],
    volumeYearAgo: 0.96,
  },
  // Steady climb on everything.
  summit: {
    meanHours: 18,
    estimators: ["Priya", "Owen", "Tess", "Marco"],
    yearAgo: { parts_gp_pct: 27, labor_gp_pct: 58, touch_time: 3.3, key_to_key_days: 9, close_rate_pct: 45, supplement_ratio_pct: 13, post_production_supp_pct: 24, promise_hit_pct: 80, scan_rate_pct: 90 },
    spells: [{ from: 7, to: 5, volume: 1.2, days: 1.05 }],
    volumeYearAgo: 0.82,
  },
  // Fast and profitable; scanning fell off during the year.
  canyon: {
    meanHours: 17,
    estimators: ["Jo", "Wes", "Nina"],
    yearAgo: { touch_time: 4.4, key_to_key_days: 6.3, scan_rate_pct: 93, calibration_capture_pct: 74, supplement_ratio_pct: 6 },
    spells: [],
    volumeYearAgo: 1.08,
  },
  // Small shop drifting the wrong way.
  mesa: {
    meanHours: 15,
    estimators: ["Ruben", "Kay"],
    yearAgo: { touch_time: 2.7, key_to_key_days: 11, close_rate_pct: 40, supplement_ratio_pct: 15, promise_hit_pct: 75 },
    spells: [],
    volumeYearAgo: 1.1,
  },
};

/** Goals for things a shop's scorecard doesn't measure yet (Mesa has no books connected). */
const FALLBACK: Record<MeasuredId, number> = {
  touch_time: 2.6, key_to_key_days: 11, wip_ratio: 11, parts_gp_pct: 25, labor_gp_pct: 54, dso_days: 27, billing_leakage_pct: 1.8,
  credits_over_30_pct: 4.5, parts_accuracy_pct: 78, supplement_ratio_pct: 16, post_production_supp_pct: 32, close_rate_pct: 38,
  promise_hit_pct: 72, calibration_capture_pct: 72, scan_rate_pct: 85,
};

/* ------------------------------------------------------------------ word lists (all fictional or generic) */

const VEHICLES = [
  "2021 Toyota RAV4", "2019 Honda Accord", "2022 Ford F-150", "2020 Subaru Outback", "2023 Honda CR-V", "2018 Toyota Camry",
  "2021 Chevrolet Silverado", "2022 Tesla Model Y", "2020 Jeep Grand Cherokee", "2019 Nissan Rogue", "2023 Kia Telluride",
  "2017 Honda Civic", "2024 Hyundai Tucson", "2021 Mazda CX-5", "2022 Ram 1500", "2020 Toyota Tacoma", "2019 Ford Escape",
  "2023 Subaru Forester", "2018 Chevrolet Equinox", "2021 BMW X3", "2022 Volkswagen Tiguan", "2020 GMC Sierra", "2024 Toyota Corolla",
  "2019 Lexus RX 350", "2021 Audi Q5", "2016 Ford Fusion", "2023 Ford Explorer", "2020 Tesla Model 3", "2022 Hyundai Elantra",
];
const CUSTOMERS = ["Maria G.", "Tom H.", "Lena P.", "Ray S.", "Ana K.", "Derek W.", "Joy M.", "Carl B.", "Tina R.", "Omar F.", "Beth L.", "Hugh D.", "Ivy N."];
const PAYERS: { name: string; type: Job["payType"]; upTo: number; payDays: number; supp: number }[] = [
  { name: "Carrier A", type: "insurer", upTo: 0.24, payDays: 0.8, supp: 0.9 },
  { name: "Carrier B", type: "insurer", upTo: 0.41, payDays: 1.6, supp: 1.25 },
  { name: "Carrier C", type: "insurer", upTo: 0.52, payDays: 1, supp: 1 },
  { name: "Carrier D", type: "insurer", upTo: 0.6, payDays: 2, supp: 1.1 },
  { name: "Customer pay", type: "customer", upTo: 0.95, payDays: 0.35, supp: 0.7 },
  { name: "Dealer partner", type: "dealer", upTo: 1, payDays: 1.5, supp: 0.5 },
];
const REASONS: [string, number][] = [
  ["Damaged part", 0.31], ["Wrong part", 0.53], ["Not needed", 0.71], ["Core charge", 0.83], ["Ordered twice", 0.89], ["Vendor sent wrong part", 0.94], ["Poor fit", 0.97], ["Repair cancelled", 1],
];
/** Labor hours per job, as multiples of the shop's average: lots of small jobs, a few huge ones. */
const HOURS_CURVE: [number, number][] = [[0, 0.06], [0.1, 0.12], [0.25, 0.36], [0.5, 0.8], [0.75, 1.4], [0.9, 2.15], [0.97, 3.1], [1, 4.4]];
/** How a job's waiting time before and after production splits between stages. */
const PRE: [StageId, number][] = [["check_in", 0.16], ["blueprint", 0.2], ["approval", 0.28], ["parts", 0.36]];
const PROD: [StageId, number][] = [["body", 0.46], ["paint", 0.3], ["reassembly", 0.24]];
const POST: [StageId, number][] = [["detail", 0.45], ["pickup", 0.55]];

/* ------------------------------------------------------------------ helpers */

/** Evenly spread "random" numbers: the same every time, and shares come out close to exact. */
const spread = (i: number, stream: number) => {
  const v = (i + 1) * Math.sqrt([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61][stream]) + stream * 0.137;
  return v - Math.floor(v);
};
const curve = (pts: [number, number][], u: number) => {
  const k = Math.max(1, pts.findIndex((p) => p[0] >= u));
  const [x0, y0] = pts[k - 1];
  const [x1, y1] = pts[k];
  return y0 + ((u - x0) / (x1 - x0)) * (y1 - y0);
};
/** Calendar-day offset of the nth work day back from Friday (n = 0). Negative n is the future. */
const dayOf = (n: number) => -(Math.floor(n / 5) * 7 + (((n % 5) + 5) % 5));
/** Rounds while carrying the leftover forward, so long-run totals stay exact. */
function carrying() {
  let left = 0;
  return (want: number, min: number) => {
    const v = Math.max(min, Math.round(want + left));
    left += want - v;
    return v;
  };
}

const HISTORY_DAYS = 300; // work days back: 13+ months
const STEADY_DAYS = 66; // the scored window (90 calendar days): metrics sit at today's value

/* ------------------------------------------------------------------ generator */

export type Knobs = Record<MeasuredId, number>;

function generate(shop: SampleShop, story: Story, k: Knobs): ShopHistory {
  const goal = (id: MeasuredId) => (shop.values[id] as number | null | undefined) ?? FALLBACK[id];
  /** Knob value for a job delivered n work days ago, moving from the year-ago level to today's. */
  const at = (id: MeasuredId, n: number) => {
    const was = story.yearAgo[id];
    if (was == null) return k[id];
    const f = Math.min(1, Math.max(0, (n - STEADY_DAYS) / (260 - STEADY_DAYS)));
    return k[id] * (1 + (was / goal(id) - 1) * f);
  };
  const spell = (n: number) => story.spells.find((s) => n / 5 < s.from + 1 && n / 5 >= s.to);
  const perDay = (shop.profile.monthlyROs * 12) / 260;
  const avg = shop.profile.avgRO * 100;

  const prodDays = carrying();
  const totalDays = carrying();
  const jobs: Job[] = [];
  const unsold: UnsoldEstimate[] = [];
  let due = 0;
  let unsoldDue = 0;
  let i = 0;

  const make = (n: number, stuck: { inDaysAgo: number; stage: StageId } | null): Job => {
    const u = (s: number) => spread(i, s);
    const size = curve(HOURS_CURVE, u(0));
    const hours = Math.max(0.5, Math.round(size * story.meanHours * 10) / 10);
    const payer = PAYERS.find((p) => u(1) < p.upTo) ?? PAYERS[PAYERS.length - 1];
    const e = Math.floor(u(2) * story.estimators.length);
    // One estimator per shop writes noticeably more late supplements, one noticeably fewer.
    const suppSkill = e === 0 ? 1.4 : e === 1 ? 0.65 : 1;

    const parts = Math.round(avg * 0.53 * size * (0.6 + 0.8 * u(3)));
    const labor = Math.round(avg * 0.38 * size);
    const material = Math.round(avg * 0.07 * size);
    const other = Math.round(avg * 0.02 * size * 2 * u(4));
    const total = parts + labor + material + other;

    const slow = spell(n)?.days ?? 1;
    const pDays = prodDays(((0.3 * story.meanHours + 0.7 * hours) / at("touch_time", n)) * slow, 1);
    // Whole visit in calendar days; five work days to seven calendar days.
    const visit = totalDays(at("key_to_key_days", n) * (0.55 + 0.45 * (hours / story.meanHours)) * slow * (5 / 7), pDays + 1);
    const around = visit - (pDays - 1);
    const post = Math.max(0, Math.min(around - 1, Math.round(around * 0.35)));
    const nDone = n + post;
    const nStart = nDone + pDays - 1;
    const nIn = nStart + (around - post);
    const out = dayOf(n);
    const start = dayOf(nStart);
    const done = dayOf(nDone);
    const vin = stuck ? dayOf(stuck.inDaysAgo) : dayOf(nIn);
    const stageDays = {} as Record<StageId, number>;
    const lay = (list: [StageId, number][], days: number) => list.forEach(([id, share]) => (stageDays[id] = days * share));
    lay(PRE, start - vin);
    lay(PROD, done - start);
    lay(POST, out - done);

    const late = u(5) < at("post_production_supp_pct", n) / 100;
    const afterLock = late || u(5) < Math.min(0.9, (at("post_production_supp_pct", n) / 100) * 1.35);
    const suppShare = afterLock ? Math.min(0.7, (at("supplement_ratio_pct", n) / 100) * suppSkill * payer.supp * (0.6 + 0.8 * u(6))) : 0;
    const blueprint = Math.round(total * (1 - suppShare));

    const accurate = u(7) < at("parts_accuracy_pct", n) / 100;
    const returns: PartReturn[] = [];
    if (!accurate) {
      const on = start + Math.round(u(8) * (done - start));
      const slowCredit = u(9) < k.credits_over_30_pct;
      const credited = on + (slowCredit ? 150 : 4 + Math.round(u(10) * 20));
      returns.push({
        reason: REASONS.find((r) => u(11) <= r[1])![0],
        cents: Math.round(parts * (0.12 + 0.3 * u(12))),
        returnedOn: on,
        creditedOn: credited <= 0 ? credited : null,
      });
    }
    const wait = -Math.log(1 - 0.985 * u(13)) * at("dso_days", n) * payer.payDays;
    const short = payer.type !== "customer" && u(14) < 0.2 ? Math.round(total * Math.min(0.5, (at("billing_leakage_pct", n) / 100) * (0.5 + u(15)))) : 0;
    const needsCal = u(16) < 0.3;
    const j: Job = {
      ro: "",
      vehicle: VEHICLES[Math.floor(u(10) * VEHICLES.length)],
      payer: payer.name,
      payType: payer.type,
      estimator: story.estimators[e],
      laborHours: hours,
      partsCents: parts,
      laborCents: labor,
      materialCents: material,
      otherCents: other,
      totalCents: total,
      partsCostCents: Math.round(parts * (1 - at("parts_gp_pct", n) / 100 + (u(6) - 0.5) * 0.12)),
      laborCostCents: Math.round(labor * (1 - at("labor_gp_pct", n) / 100 + (u(8) - 0.5) * 0.08)),
      otherCostCents: Math.round((material + other) * 0.7),
      vehicleInOn: vin,
      productionStartOn: start,
      completeOn: done,
      deliveredOn: out,
      firstPromiseOn: u(17) < at("promise_hit_pct", n) / 100 ? dayOf(n - Math.floor(u(12) * 2)) : dayOf(n + 1 + Math.floor(u(12) * 5)),
      productionDays: pDays,
      firstEstimateCents: Math.round(blueprint * (0.76 + 0.2 * u(4))),
      blueprintCents: blueprint,
      lateSupplement: late,
      stageDays,
      scanned: u(9) < at("scan_rate_pct", n) / 100,
      calibrationNeeded: needsCal,
      calibrationBilled: needsCal && u(11) < at("calibration_capture_pct", n) / 100,
      returns,
      paidOn: out + Math.round(wait),
      shortPaidCents: short,
      creditBalanceCents: payer.type === "insurer" && u(15) > 0.93 && out > -150 ? Math.round(total * 0.08) : 0,
      stuckIn: stuck?.stage ?? null,
    };

    // Customer-pay estimates that never became a job, written around the time this one was.
    if (payer.type === "customer" && !stuck) {
      unsoldDue += 100 / at("close_rate_pct", n) - 1;
      while (unsoldDue >= 1) {
        unsoldDue--;
        const q = i * 3 + unsold.length;
        unsold.push({
          customer: CUSTOMERS[Math.floor(spread(q, 1) * CUSTOMERS.length)],
          vehicle: VEHICLES[Math.floor(spread(q, 3) * VEHICLES.length)],
          estimator: story.estimators[Math.floor(spread(q, 5) * story.estimators.length)],
          cents: Math.round((avg * (0.25 + 1.1 * spread(q, 7))) / 100) * 100,
          writtenOn: vin - Math.floor(spread(q, 11) * 3),
        });
      }
    }
    i++;
    return j;
  };

  // Oldest first, running on past today: jobs due out later are the cars in the shop now.
  for (let n = HISTORY_DAYS; n >= -45; n--) {
    const drift = 1 + (story.volumeYearAgo - 1) * Math.min(1, Math.max(0, (n - STEADY_DAYS) / (260 - STEADY_DAYS)));
    const wobble = 1 + 0.18 * (spread(Math.floor((n + 100) / 5), 2) - 0.5);
    due += perDay * drift * wobble * (spell(n)?.volume ?? 1);
    while (due >= 1) {
      due--;
      jobs.push(make(n, null));
    }
  }
  jobs.forEach((j, x) => (j.ro = String(24000 + x * 2)));
  const delivered = jobs.filter((j) => j.deliveredOn <= 0);
  const open = jobs.filter((j) => j.deliveredOn > 0 && j.vehicleInOn <= 0);

  // Real shops also hold cars that have stopped moving. Add enough to reach the shop's cars-in-shop number.
  const stuckStages: StageId[] = ["parts", "approval", "parts", "pickup", "parts", "approval", "body"];
  const extra = Math.max(0, Math.round(k.wip_ratio * perDay) - open.length);
  const usedOdd = new Set<number>();
  for (let s = 0; s < extra; s++) {
    const daysAgo = 12 + Math.round(38 * spread(s, 3) ** 2);
    const j = make(-3 - (s % 9), { inDaysAgo: daysAgo, stage: stuckStages[s % stuckStages.length] });
    // Odd numbers (moving cars get even ones), stepping down past any already used.
    let no = 24001 + 2 * (delivered.length - Math.round(daysAgo * perDay * 0.6));
    while (usedOdd.has(no)) no -= 2;
    usedOdd.add(no);
    j.ro = String(no);
    j.firstPromiseOn = Math.min(j.firstPromiseOn, dayOf(Math.max(1, daysAgo - 10)));
    open.push(j);
  }
  return { delivered, open, unsold: unsold.filter((x) => x.writtenOn <= 0) };
}

/** Measure, nudge each knob toward its goal, repeat. Fixed number of rounds, so it is always the same answer. */
export function tuneKnobs(shop: SampleShop): Knobs {
  const story = STORY[shop.id];
  const goals = Object.fromEntries(
    Object.keys(FALLBACK).map((id) => [id, (shop.values[id] as number | null | undefined) ?? FALLBACK[id as MeasuredId]]),
  ) as Knobs;
  const k: Knobs = { ...goals, supplement_ratio_pct: goals.supplement_ratio_pct * 2, billing_leakage_pct: goals.billing_leakage_pct * 8, credits_over_30_pct: 0.2 };
  let best = { ...k };
  let bestErr = Infinity;
  for (let round = 0; round < 14; round++) {
    const h = generate(shop, story, k);
    const got = measure(h, shop.profile);
    const tried = { ...k };
    let err = 0;
    for (const id of Object.keys(goals) as MeasuredId[]) {
      err += Math.abs(got[id] / goals[id] - 1);
      const step = Math.max(0.6, Math.min(1.6, goals[id] / Math.max(1e-6, got[id])));
      k[id] *= 1 + (step - 1) * 0.7;
    }
    if (err < bestErr) {
      bestErr = err;
      best = tried;
    }
  }
  return best;
}

const cache = new Map<string, ShopHistory>();

export function shopHistory(shopId: string): ShopHistory {
  let h = cache.get(shopId);
  if (!h) {
    const shop = SAMPLE_SHOPS.find((s) => s.id === shopId);
    if (!shop || !STORY[shopId]) throw new Error(`No sample history for ${shopId}`);
    h = generate(shop, STORY[shopId], (KNOBS as Record<string, Knobs>)[shopId]);
    cache.set(shopId, h);
  }
  return h;
}

/* ------------------------------------------------------------------ calendar */

const DAY = 864e5;
/** The Friday the demo is "as of": today if it is Friday, else the last one. */
export function asOfDate(now = new Date()): string {
  const t = Date.parse(now.toISOString().slice(0, 10) + "T12:00:00Z");
  return new Date(t - ((new Date(t).getUTCDay() + 2) % 7) * DAY).toISOString().slice(0, 10);
}
export const dateOf = (asOf: string, offset: number) => new Date(Date.parse(asOf + "T12:00:00Z") + offset * DAY).toISOString().slice(0, 10);
