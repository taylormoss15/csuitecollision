/**
 * "Where do you think you rank?": one headline metric per area, shown as the
 * eight level ranges built from the anchors (never typed in by hand).
 */
import { AREAS, LEVELS, METRICS, type AreaId, type Metric } from "@/lib/scoring/config";
import { levelThresholds, levelOf, scoreMetric } from "@/lib/scoring/engine";

/** Headline metric and plain question per area. Edit the wording freely. */
export const HEADLINE: Record<AreaId, { metricId: string; question: string }> = {
  financial: { metricId: "total_gp_pct", question: "Total gross profit" },
  operations: { metricId: "touch_time", question: "Touch time: labor hours per day a car is in production" },
  estimating: { metricId: "supplement_ratio_pct", question: "Share of the final bill added after the blueprint" },
  labor: { metricId: "hours_per_tech_day", question: "Hours produced per tech per day" },
  capture: { metricId: "close_rate_pct", question: "Customer-pay estimates you close" },
  customer: { metricId: "promise_hit_pct", question: "Cars delivered by the first promised date" },
  quality: { metricId: "calibration_capture_pct", question: "Required calibrations you actually bill" },
  marketing: { metricId: "reviews_per_100", question: "New Google reviews per 100 cars delivered" },
};

export const headlineMetrics = () =>
  AREAS.map((a) => ({ area: a, metric: METRICS.find((m) => m.id === HEADLINE[a.id].metricId)!, question: HEADLINE[a.id].question }));

const UNIT: Record<Metric["unit"], string> = { "%": "%", hrs: " hrs", days: " days", min: " min", stars: "★", count: "", ratio: "", score: "" };
export const unitOf = (m: Metric) => UNIT[m.unit];
export const fmtNum = (v: number) => (Math.abs(v) >= 20 ? Math.round(v) : Math.round(v * 10) / 10);
export const fmtValue = (m: Metric, v: number) => `${fmtNum(v)}${unitOf(m)}`;

/** The eight ranges, best level first, e.g. "≥ 4.5 hrs" for Elite, "3–4.5 hrs" below. */
export function levelRanges(m: Metric): { level: string; text: string }[] {
  const th = levelThresholds(m);
  const higher = m.anchors[3] > m.anchors[0];
  const u = unitOf(m);
  return th.map((t, i) => {
    const lo = t.value;
    const top = i ? th[i - 1].value : null;
    let text: string;
    if (i === 0) text = `${higher ? "≥" : "≤"} ${fmtNum(lo)}${u}`;
    else if (LEVELS[i].min === 0) text = `${higher ? "<" : ">"} ${fmtNum(top!)}${u}`;
    else text = higher ? `${fmtNum(lo)}–${fmtNum(top!)}${u}` : `${fmtNum(top!)}–${fmtNum(lo)}${u}`;
    return { level: t.level, text };
  });
}

/** Midpoint score used to turn a guessed level into a number for "You thought". */
export const LEVEL_MIDPOINT: Record<string, number> = Object.fromEntries(
  LEVELS.map((l, i) => [l.name, i === 0 ? 95 : l.min === 0 ? 15 : (l.min + LEVELS[i - 1].min) / 2]),
);

/** Weighted overall from guessed levels (area weights from config). */
export function guessedOverall(guesses: Record<string, string | null | undefined>): number | null {
  let s = 0;
  let w = 0;
  for (const a of AREAS) {
    const g = guesses[HEADLINE[a.id].metricId];
    if (g) {
      s += LEVEL_MIDPOINT[g] * a.weight;
      w += a.weight;
    }
  }
  return w ? Math.round((s / w) * 10) / 10 : null;
}

export const levelNameOf = (m: Metric, v: number) => levelOf(scoreMetric(v, m.anchors)).name;
export const levelIndex = (name: string) => LEVELS.findIndex((l) => l.name === name);
