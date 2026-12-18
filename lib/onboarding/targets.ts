/**
 * Suggested first targets: for every catalog metric we can measure, aim
 * TARGET_LEVEL_JUMP levels above today (values from the anchors), price the
 * move with the leak model, and rank by dollars a month.
 */
import { LEVELS, METRICS, type Metric } from "@/lib/scoring/config";
import { levelOf, scoreMetric, valueForScore } from "@/lib/scoring/engine";
import { hasLeakModel, targetValue, type ShopProfile } from "@/lib/scoring/leaks";
import { fmtValue } from "./headline";
import { MIN_TARGET_DOLLARS, TARGETS, TARGET_LEVEL_JUMP, type TargetDef } from "./plan-catalog";

export interface Suggestion extends TargetDef {
  metricName: string;
  from: number;
  to: number;
  fromText: string;
  toText: string;
  toLevel: string;
  monthly: number;
  lesson: string;
  trainingSource: string;
  steps: string[];
}

export interface SuggestOptions {
  /** Rule catalog to use. Defaults to the live one (admin-published, else plan-catalog.ts). */
  catalog?: readonly TargetDef[];
  jump?: number;
  minUsd?: number;
  /** Metric ids staff hid for this shop in the admin review queue. */
  hidden?: ReadonlySet<string>;
  /** Metric anchors to use. Defaults to the live config. */
  metrics?: readonly Metric[];
}

export function suggestTargets(values: Record<string, number>, profile: ShopProfile | null, opts: SuggestOptions = {}): Suggestion[] {
  const catalog = opts.catalog ?? TARGETS;
  const jump = opts.jump ?? TARGET_LEVEL_JUMP;
  const minUsd = opts.minUsd ?? MIN_TARGET_DOLLARS;
  const metrics = opts.metrics ?? METRICS;
  const out: Suggestion[] = [];
  for (const t of catalog) {
    if (t.on === false || opts.hidden?.has(t.metricId)) continue;
    const m = metrics.find((x) => x.id === t.metricId);
    const from = values[t.metricId];
    if (!m || from == null) continue;
    const idx = LEVELS.findIndex((l) => l.name === levelOf(scoreMetric(from, m.anchors)).name);
    if (idx <= 0) continue; // already Elite
    const goal = LEVELS[Math.max(0, idx - jump)];
    const raw = valueForScore(goal.min, m.anchors);
    const to = m.unit === "%" || m.unit === "count" ? Math.round(raw) : Math.round(raw * 10) / 10;
    const monthly = profile ? targetValue(t.metricId, from, to, profile) : 0;
    if (minUsd > 0 && profile && hasLeakModel(t.metricId) && monthly < minUsd) continue;
    out.push({
      ...t,
      metricName: m.name,
      from,
      to,
      fromText: fmtValue(m, from),
      toText: fmtValue(m, to),
      toLevel: goal.name,
      monthly,
      lesson: t.lesson || m.lesson,
      trainingSource: t.trainingSource ?? "C Suite LMS",
      steps: t.steps ?? [],
    });
  }
  return out.sort((a, b) => b.monthly - a.monthly);
}
