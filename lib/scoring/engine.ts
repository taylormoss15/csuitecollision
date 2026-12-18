/**
 * Reference scoring engine. Pure functions, no I/O, so the demo app, tests and
 * the Metric Studio all share one implementation. Rules are documented in
 * docs/demo-build/SCORING.md and parameterised in ./config.
 */
import { AREAS, LEVELS, METRICS, RULES, type Area, type AreaId, type Level, type Metric } from "./config";

/** Raw metric values for one shop. Missing or null = no data for that metric. */
export type ShopValues = Partial<Record<string, number | null>>;

export interface MetricResult {
  metric: Metric;
  value: number | null;
  score: number | null;
  level: Level | null;
}

export interface AreaResult {
  id: AreaId;
  name: string;
  weight: number;
  coverage: number; // 0..1 share of the area's metric weight that has data
  score: number | null; // null = "Not scored"
  level: Level | null;
  metrics: MetricResult[];
  missingSources: string[];
}

export interface ShopResult {
  overall: number | null;
  level: Level | null;
  /** Level before gates were applied, if a gate lowered it. */
  ungatedLevel: Level | null;
  gatesApplied: string[];
  coverage: number; // 0..1 share of total weight scored
  provisional: boolean;
  areas: AreaResult[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export const levelOf = (score: number): Level => LEVELS.find((l) => score >= l.min)!;
export const nextLevelOf = (score: number): Level | undefined =>
  [...LEVELS].reverse().find((l) => l.min > score);
export const levelByName = (name: string): Level => LEVELS.find((l) => l.name === name)!;

/**
 * Piecewise-linear score between the four anchors (0, 60, 90, 100), capped at 0..100.
 * Works for both "higher is better" and "lower is better" metrics because the
 * anchors themselves are ordered from worst to best.
 */
export function scoreMetric(value: number, anchors: readonly number[]): number {
  const pts = RULES.anchorScores;
  const higher = anchors[3] > anchors[0];
  const better = (a: number, b: number) => (higher ? a >= b : a <= b);
  if (!better(value, anchors[0])) return 0;
  if (better(value, anchors[3])) return 100;
  for (let i = 0; i < 3; i++) {
    const [a, b] = [anchors[i], anchors[i + 1]];
    if (better(value, a) && !better(value, b)) {
      return pts[i] + ((value - a) / (b - a)) * (pts[i + 1] - pts[i]);
    }
  }
  return 100;
}

/** Inverse of scoreMetric: the raw value needed to reach a score. */
export function valueForScore(score: number, anchors: readonly number[]): number {
  const pts = RULES.anchorScores;
  const s = Math.max(0, Math.min(100, score));
  for (let i = 0; i < 3; i++) {
    if (s <= pts[i + 1]) {
      const t = (s - pts[i]) / (pts[i + 1] - pts[i]);
      return anchors[i] + t * (anchors[i + 1] - anchors[i]);
    }
  }
  return anchors[3];
}

/** The raw value a metric needs for each of the eight levels. */
export function levelThresholds(metric: Metric): { level: string; value: number }[] {
  return LEVELS.map((l) => ({ level: l.name, value: valueForScore(l.min, metric.anchors) }));
}

/** The parts of the config that scoring reads. The admin console previews drafts by passing its own. */
export interface ScoringParams {
  areas: readonly Area[];
  metrics: readonly Metric[];
  rules: {
    areaMinCoverage: number;
    overallMinCoverageForFinal: number;
    gates: { qualityFloor: number; qualityCapLevel: string; scanRateFloor: number; scanCapLevel: string };
  };
}

/** Score with the live config. */
export function scoreShop(values: ShopValues): ShopResult {
  return scoreShopWith(values, { areas: AREAS, metrics: METRICS, rules: RULES });
}

/** Score with any config (the live one, or an admin draft for preview). */
export function scoreShopWith(values: ShopValues, p: ScoringParams): ShopResult {
  const AREAS = p.areas;
  const METRICS = p.metrics;
  const RULES = p.rules;
  const areas: AreaResult[] = AREAS.map((area) => {
    const ms = METRICS.filter((m) => m.area === area.id);
    const metrics: MetricResult[] = ms.map((metric) => {
      const v = values[metric.id];
      const value = v === undefined || v === null || Number.isNaN(v) ? null : v;
      const score = value === null ? null : scoreMetric(value, metric.anchors);
      return { metric, value, score, level: score === null ? null : levelOf(score) };
    });
    const total = ms.reduce((s, m) => s + m.weight, 0);
    const scored = metrics.filter((r) => r.score !== null);
    const covered = scored.reduce((s, r) => s + r.metric.weight, 0);
    const coverage = covered / total;
    const score =
      coverage >= RULES.areaMinCoverage
        ? scored.reduce((s, r) => s + r.score! * r.metric.weight, 0) / covered
        : null;
    const missingSources = [
      ...new Set(metrics.filter((r) => r.score === null).flatMap((r) => r.metric.sources)),
    ];
    return {
      id: area.id,
      name: area.name,
      weight: area.weight,
      coverage,
      score: score === null ? null : round1(score),
      level: score === null ? null : levelOf(score),
      metrics,
      missingSources,
    };
  });

  const totalWeight = AREAS.reduce((s, a) => s + a.weight, 0);
  const scoredAreas = areas.filter((a) => a.score !== null);
  const scoredWeight = scoredAreas.reduce((s, a) => s + a.weight, 0);
  // Coverage counts real metric data, not just scored areas.
  const coverage = areas.reduce((s, a) => s + (a.score !== null ? a.weight * a.coverage : 0), 0) / totalWeight;

  if (scoredWeight === 0) {
    return { overall: null, level: null, ungatedLevel: null, gatesApplied: [], coverage, provisional: true, areas };
  }

  const overall = round1(scoredAreas.reduce((s, a) => s + a.score! * a.weight, 0) / scoredWeight);
  const ungated = levelOf(overall);
  let level = ungated;
  const gatesApplied: string[] = [];

  const capAt = (name: string, reason: string) => {
    const cap = levelByName(name);
    if (level.min > cap.min) {
      level = cap;
      gatesApplied.push(reason);
    }
  };
  const quality = areas.find((a) => a.id === "quality");
  if (quality?.score != null && quality.score < RULES.gates.qualityFloor) {
    capAt(RULES.gates.qualityCapLevel, `Repair quality and safety is below ${RULES.gates.qualityFloor}`);
  }
  const scan = values["scan_rate_pct"];
  if (scan != null && scan < RULES.gates.scanRateFloor) {
    capAt(RULES.gates.scanCapLevel, `Pre/post scan rate is below ${RULES.gates.scanRateFloor}%`);
  }

  return {
    overall,
    level,
    ungatedLevel: level === ungated ? null : ungated,
    gatesApplied,
    coverage,
    provisional: coverage < RULES.overallMinCoverageForFinal,
    areas,
  };
}

export interface NextTarget {
  area: AreaId;
  nextLevel: string;
  metricId: string;
  metricName: string;
  from: number;
  to: number;
  scoreGain: number;
}

/**
 * The single metric move that lifts an area to its next level with the fewest
 * metric points. Dollar value is attached by the leak model, not here.
 */
export function nextTarget(area: AreaResult): NextTarget | null {
  if (area.score === null) return null;
  const next = nextLevelOf(area.score);
  if (!next) return null;
  const covered = area.metrics.filter((r) => r.score !== null).reduce((s, r) => s + r.metric.weight, 0);
  const neededAreaGain = next.min - area.score;
  let best: NextTarget | null = null;
  for (const r of area.metrics) {
    if (r.score === null || r.value === null) continue;
    const required = r.score + (neededAreaGain * covered) / r.metric.weight;
    if (required > 100) continue;
    const gain = required - r.score;
    if (!best || gain < best.scoreGain) {
      best = {
        area: area.id,
        nextLevel: next.name,
        metricId: r.metric.id,
        metricName: r.metric.name,
        from: r.value,
        to: Math.round(valueForScore(required, r.metric.anchors) * 100) / 100,
        scoreGain: round1(gain),
      };
    }
  }
  return best;
}

/* ---------------------------------------------------------------------------
 * Earned level vs pulse (stability rules)
 * ------------------------------------------------------------------------- */

export type EarnedStatus = "steady" | "at_risk" | "promoted" | "demoted" | "gated";

export interface EarnedWeek {
  week: number;
  score: number;
  earned: string;
  status: EarnedStatus;
}

/**
 * Walk a series of weekly overall (or area) scores and return the sticky
 * "earned" level each week. Safety gates are applied by the caller via
 * `gateCap` per week and take effect immediately, with no buffer.
 */
export function earnedLevels(
  weeklyScores: number[],
  startLevel?: string,
  gateCap?: (week: number) => string | null,
): EarnedWeek[] {
  const { promoteWeeks, demoteBuffer, demoteWeeks, maxOneDropPerWeeks } = RULES.stability;
  const idx = (name: string) => LEVELS.findIndex((l) => l.name === name);
  let earned = startLevel ? idx(startLevel) : idx(levelOf(weeklyScores[0] ?? 0).name);
  let above = 0;
  let below = 0;
  let lastDropWeek = -Infinity;
  const out: EarnedWeek[] = [];

  weeklyScores.forEach((score, week) => {
    let status: EarnedStatus = "steady";
    const current = LEVELS[earned];
    const up = earned > 0 ? LEVELS[earned - 1] : null;
    const capName = gateCap?.(week) ?? null;
    const capIdx = capName ? idx(capName) : 0;

    // Promotion: at/above the next threshold for N consecutive checks, one level at a time.
    above = up && score >= up.min ? above + 1 : 0;
    if (up && above >= promoteWeeks && earned - 1 >= capIdx) {
      earned -= 1;
      above = 0;
      below = 0;
      status = "promoted";
    } else {
      // Demotion: below (threshold − buffer) for M consecutive checks, max one drop per window.
      below = score < current.min - demoteBuffer ? below + 1 : 0;
      if (below > 0) status = "at_risk";
      if (below >= demoteWeeks && week - lastDropWeek >= maxOneDropPerWeeks && earned < LEVELS.length - 1) {
        earned += 1;
        lastDropWeek = week;
        below = 0;
        status = "demoted";
      }
    }

    // Safety gates hit immediately, with no buffer.
    if (capName && (earned < capIdx || idx(levelOf(score).name) < capIdx)) {
      earned = Math.max(earned, capIdx);
      status = "gated";
    }
    out.push({ week, score, earned: LEVELS[earned].name, status });
  });
  return out;
}

/** Pulse: 30-day score change, with a warning when it falls past the threshold. */
export function pulse(scoreNow: number, score30DaysAgo: number) {
  const delta = round1(scoreNow - score30DaysAgo);
  return { delta, trend: delta > 0.5 ? "up" : delta < -0.5 ? "down" : "flat", warn: delta <= RULES.pulse.warnDelta };
}
