/**
 * Suggested first targets: for every catalog metric we can measure, aim
 * TARGET_LEVEL_JUMP levels above today (values from the anchors), price the
 * move with the leak model, and rank by dollars a month.
 */
import { LEVELS, METRICS } from "@/lib/scoring/config";
import { levelOf, scoreMetric, valueForScore } from "@/lib/scoring/engine";
import { targetValue, type ShopProfile } from "@/lib/scoring/leaks";
import { fmtValue } from "./headline";
import { TARGETS, TARGET_LEVEL_JUMP, type TargetDef } from "./plan-catalog";

export interface Suggestion extends TargetDef {
  metricName: string;
  from: number;
  to: number;
  fromText: string;
  toText: string;
  toLevel: string;
  monthly: number;
  lesson: string;
}

export function suggestTargets(values: Record<string, number>, profile: ShopProfile | null): Suggestion[] {
  const out: Suggestion[] = [];
  for (const t of TARGETS) {
    const m = METRICS.find((x) => x.id === t.metricId);
    const from = values[t.metricId];
    if (!m || from == null) continue;
    const idx = LEVELS.findIndex((l) => l.name === levelOf(scoreMetric(from, m.anchors)).name);
    if (idx <= 0) continue; // already Elite
    const goal = LEVELS[Math.max(0, idx - TARGET_LEVEL_JUMP)];
    const raw = valueForScore(goal.min, m.anchors);
    const to = m.unit === "%" || m.unit === "count" ? Math.round(raw) : Math.round(raw * 10) / 10;
    out.push({
      ...t,
      metricName: m.name,
      from,
      to,
      fromText: fmtValue(m, from),
      toText: fmtValue(m, to),
      toLevel: goal.name,
      monthly: profile ? targetValue(t.metricId, from, to, profile) : 0,
      lesson: m.lesson,
    });
  }
  return out.sort((a, b) => b.monthly - a.monthly);
}
