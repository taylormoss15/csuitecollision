/**
 * Builds everything the owner scorecard shows from raw metric values, using
 * only the scoring engine and leak model (no math in components).
 * Shared by the real shop page (/scorecard) and the sample shops (/demo/[shop]).
 */
import { LEVELS, METRICS, RULES, type IntegrationId } from "./scoring/config";
import { earnedLevels, nextLevelOf, nextTarget, pulse, scoreShop, type AreaResult, type EarnedWeek, type ShopResult, type ShopValues } from "./scoring/engine";
import { leaksFor, metricSteps, monthlySales, type LeakResult, type ShopProfile } from "./scoring/leaks";
import { eventKind, type EventTone, type ShopEvent } from "./events";
import { fmtValue, levelRanges } from "./onboarding/headline";
import { FEED_LABEL } from "./onboarding/coverage";

/** One rung toward the next levels, formatted: "25%" for Established, worth $1,575/mo. */
export interface Step {
  level: string;
  to: string;
  monthly: number | null;
}

export interface LeakRow extends LeakResult {
  metricName: string;
  current: string;
  steps: Step[];
}

export interface ChartEvent {
  id?: string;
  on: string;
  label: string;
  note: string | null;
  tone: EventTone;
  /** Position on the chart, 0 = first week shown, weeks-1 = this week. */
  at: number;
}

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
    steps: Step[];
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
  leaks: LeakRow[];
  leakTotal: number;
  /** Monthly sales the dollar estimates assume, if we know it. */
  monthlySales: number | null;
  summary: {
    strongest: AreaResult | null;
    weakest: AreaResult | null;
    /** The single next-level move worth the most dollars a month. */
    bestMove: { metricName: string; from: string; step: Step; owner: string } | null;
  };
  /** Weekly overall scores with the sticky earned level; empty until there is history. */
  weekly: EarnedWeek[];
  /** ISO date of each weekly score, same order as `weekly`. */
  weekDates: string[];
  events: ChartEvent[];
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
  /** ISO date of each weekly score; defaults to weekly steps back from `today`. */
  weekDates?: string[];
  events?: ShopEvent[];
  /** ISO date for "this week" when weekDates is not given. */
  today?: string;
  /** Feeds connected (or ours/always on). Used to say what is missing. */
  feeds?: Set<string>;
}): ScorecardModel {
  const result = scoreShop(input.values);
  const leaks = input.profile ? leaksFor(input.values, input.profile) : [];
  const next = result.overall != null ? nextLevelOf(result.overall) : undefined;

  const fmtSteps = (metricId: string, value: number): Step[] => {
    const m = METRICS.find((x) => x.id === metricId)!;
    return metricSteps(metricId, value, input.profile).map((st) => ({ level: st.level, to: fmtValue(m, st.to), monthly: st.monthly }));
  };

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
          steps: r.value === null ? [] : fmtSteps(r.metric.id, r.value),
        };
      }),
    };
  });

  // The gate applies each week for the sample history (we only know today's values).
  const cap = result.gatesApplied.length ? result.level!.name : null;
  const weekly = input.weekly && input.weekly.length ? earnedLevels(input.weekly, undefined, cap ? () => cap : undefined) : [];
  const last = weekly.at(-1) ?? null;
  const today = input.today ?? new Date().toISOString().slice(0, 10);
  const weekDates =
    input.weekDates && input.weekDates.length === weekly.length
      ? input.weekDates
      : weekly.map((_, i) => addDays(today, -7 * (weekly.length - 1 - i)));
  const events: ChartEvent[] = [];
  if (weekDates.length >= 2) {
    const t0 = Date.parse(weekDates[0]);
    const span = Date.parse(weekDates.at(-1)!) - t0;
    for (const e of input.events ?? []) {
      const at = ((Date.parse(e.on) - t0) / span) * (weekDates.length - 1);
      if (at < -0.5 || at > weekDates.length - 0.5) continue;
      const k = eventKind(e.kind);
      events.push({ id: e.id, on: e.on, label: k.label, note: e.note ?? null, tone: k.tone, at: Math.max(0, Math.min(weekDates.length - 1, at)) });
    }
    events.sort((a, b) => a.at - b.at);
  } else {
    // No chart yet: still list what the owner logged.
    for (const e of input.events ?? []) {
      const k = eventKind(e.kind);
      events.push({ id: e.id, on: e.on, label: k.label, note: e.note ?? null, tone: k.tone, at: 0 });
    }
  }

  const leakRows: LeakRow[] = leaks.map((l) => {
    const m = METRICS.find((x) => x.id === l.metricId)!;
    const v = input.values[l.metricId]!;
    return { ...l, metricName: m.name, current: fmtValue(m, v), steps: fmtSteps(l.metricId, v) };
  });

  const scored = result.areas.filter((a) => a.score !== null);
  const byScore = [...scored].sort((a, b) => b.score! - a.score!);
  let bestMove: ScorecardModel["summary"]["bestMove"] = null;
  for (const a of areas)
    for (const x of a.metrics) {
      const st = x.steps[0];
      if (st && x.value && (!bestMove || (st.monthly ?? 0) > (bestMove.step.monthly ?? 0)))
        bestMove = { metricName: x.name, from: x.value, step: st, owner: x.owner };
    }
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
    leaks: leakRows,
    leakTotal: leaks.reduce((s, l) => s + l.monthly, 0),
    monthlySales: input.profile ? monthlySales(input.profile) : null,
    summary: { strongest: byScore[0] ?? null, weakest: byScore.length > 1 ? byScore.at(-1)! : null, bestMove },
    weekly,
    weekDates,
    events,
    pulse: last && monthAgo ? pulse(last.score, monthAgo.score) : null,
    earned: last,
    missingFeeds,
  };
}

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "Elite ≥ 4.5 hrs · Premier 4–4.5 hrs · …", built from the anchors. */
function thresholdsText(metricId: string) {
  const m = METRICS.find((x) => x.id === metricId)!;
  return levelRanges(m).map((r) => `${r.level} ${r.text}`).join(" · ");
}

export const LEVEL_NAMES = LEVELS.map((l) => l.name);
export const OFFICIAL_COVERAGE = RULES.overallMinCoverageForFinal;
