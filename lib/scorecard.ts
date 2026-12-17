/**
 * Builds everything the owner scorecard shows from raw metric values, using
 * only the scoring engine and leak model (no math in components).
 * Shared by the real shop page (/scorecard) and the sample shops (/demo/[shop]).
 */
import { LEVELS, METRICS, RULES, type IntegrationId } from "./scoring/config";
import { earnedLevels, nextLevelOf, nextTarget, pulse, scoreShop, type AreaResult, type EarnedWeek, type ShopResult, type ShopValues } from "./scoring/engine";
import { leaksFor, type LeakResult, type ShopProfile } from "./scoring/leaks";
import { fmtValue, levelRanges } from "./onboarding/headline";
import { FEED_LABEL } from "./onboarding/coverage";

export interface AreaCard {
  area: AreaResult;
  /** Plain-words next step, e.g. "Cut supplement ratio after blueprint from 16% to 11.8% to reach Established." */
  next: string | null;
  metrics: {
    id: string;
    name: string;
    value: string | null;
    level: string | null;
    owner: string;
    missing: string | null;
    thresholds: string;
  }[];
}

export interface ScorecardModel {
  name: string;
  city?: string;
  sample: boolean;
  result: ShopResult;
  /** Points to the next overall level, if any. */
  toNext: { level: string; points: number } | null;
  areas: AreaCard[];
  leaks: LeakResult[];
  leakTotal: number;
  /** Weekly overall scores with the sticky earned level; empty until there is history. */
  weekly: EarnedWeek[];
  pulse: ReturnType<typeof pulse> | null;
  earned: EarnedWeek | null;
  /** Feeds that would unlock unscored areas, in plain words. */
  missingFeeds: string[];
}

const label = (f: string) => FEED_LABEL[f as IntegrationId] ?? f;

export function buildScorecard(input: {
  name: string;
  city?: string;
  sample: boolean;
  values: ShopValues;
  profile: ShopProfile | null;
  /** Weekly overall scores, oldest first. */
  weekly?: number[];
  /** Feeds connected (or ours/always on). Used to say what is missing. */
  feeds?: Set<string>;
}): ScorecardModel {
  const result = scoreShop(input.values);
  const leaks = input.profile ? leaksFor(input.values, input.profile) : [];
  const next = result.overall != null ? nextLevelOf(result.overall) : undefined;

  const areas: AreaCard[] = result.areas.map((a) => {
    const t = nextTarget(a);
    const m = t ? METRICS.find((x) => x.id === t.metricId)! : null;
    const lower = m ? m.anchors[3] < m.anchors[0] : false;
    return {
      area: a,
      next:
        t && m
          ? `${lower ? "Cut" : "Raise"} ${m.name.charAt(0).toLowerCase()}${m.name.slice(1)} from ${fmtValue(m, t.from)} to ${fmtValue(m, t.to)} to reach ${t.nextLevel}.`
          : null,
      metrics: a.metrics.map((r) => {
        const missing = r.value === null ? r.metric.sources.filter((s) => !input.feeds || !input.feeds.has(s)) : [];
        return {
          id: r.metric.id,
          name: r.metric.name,
          value: r.value === null ? null : fmtValue(r.metric, r.value),
          level: r.level?.name ?? null,
          owner: r.metric.owner,
          missing: r.value === null ? (missing.length ? `Needs ${missing.map(label).join(" or ")}` : "Not enough data yet") : null,
          thresholds: thresholdsText(r.metric.id),
        };
      }),
    };
  });

  // The gate applies each week for the sample history (we only know today's values).
  const cap = result.gatesApplied.length ? result.level!.name : null;
  const weekly = input.weekly && input.weekly.length ? earnedLevels(input.weekly, undefined, cap ? () => cap : undefined) : [];
  const last = weekly.at(-1) ?? null;
  const monthAgo = weekly.length >= 5 ? weekly[weekly.length - 5] : null;

  const missingFeeds = [...new Set(result.areas.filter((a) => a.score === null).flatMap((a) => a.missingSources))]
    .filter((f) => !input.feeds || !input.feeds.has(f))
    .map(label);

  return {
    name: input.name,
    city: input.city,
    sample: input.sample,
    result,
    toNext: next && result.overall != null && !result.gatesApplied.length ? { level: next.name, points: Math.round((next.min - result.overall) * 10) / 10 } : null,
    areas,
    leaks,
    leakTotal: leaks.reduce((s, l) => s + l.monthly, 0),
    weekly,
    pulse: last && monthAgo ? pulse(last.score, monthAgo.score) : null,
    earned: last,
    missingFeeds,
  };
}

/** "Elite ≥ 4.5 hrs · Premier 4–4.5 hrs · …", built from the anchors. */
function thresholdsText(metricId: string) {
  const m = METRICS.find((x) => x.id === metricId)!;
  return levelRanges(m).map((r) => `${r.level} ${r.text}`).join(" · ");
}

export const LEVEL_NAMES = LEVELS.map((l) => l.name);
export const OFFICIAL_COVERAGE = RULES.overallMinCoverageForFinal;
