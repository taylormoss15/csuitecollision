/**
 * Admin console shapes and pure helpers, shared by server code and the
 * client-side editors (no I/O here). The draft shapes are what staff edit; the
 * published versions live in scoring_config and action_rules_version.
 */
import { AREAS, LEVELS, METRICS, RULES, type Metric, type Role } from "@/lib/scoring/config";
import { scoreShopWith, type ScoringParams, type ShopResult, type ShopValues } from "@/lib/scoring/engine";
import type { Effort, TargetDef } from "@/lib/onboarding/plan-catalog";
import type { Suggestion } from "@/lib/onboarding/targets";

/* ------------------------------------------------------------------ scoring */

export interface ScoringDraft {
  areaWeights: Record<string, number>;
  metrics: Record<string, { weight: number; anchors: [number, number, number, number] }>;
  gates: { qualityFloor: number; scanRateFloor: number };
}

/** The scoring draft that matches whatever config objects are passed (live ones by default). */
export function scoringDraftOf(areas = AREAS, metrics = METRICS, rules: { gates: { qualityFloor: number; scanRateFloor: number } } = RULES): ScoringDraft {
  return {
    areaWeights: Object.fromEntries(areas.map((a) => [a.id, a.weight])),
    metrics: Object.fromEntries(metrics.map((m) => [m.id, { weight: m.weight, anchors: [...m.anchors] as ScoringDraft["metrics"][string]["anchors"] }])),
    gates: { qualityFloor: rules.gates.qualityFloor, scanRateFloor: rules.gates.scanRateFloor },
  };
}

/** Config objects with a draft's numbers applied (copies; never touches the live ones). */
export function configFromDraft(d: ScoringDraft) {
  const areas = AREAS.map((a) => ({ ...a, weight: d.areaWeights[a.id] ?? a.weight }));
  const metrics: Metric[] = METRICS.map((m) => {
    const x = d.metrics[m.id];
    return x ? { ...m, weight: x.weight, anchors: [...x.anchors] as Metric["anchors"] } : m;
  });
  const rules = { ...RULES, gates: { ...RULES.gates, qualityFloor: d.gates.qualityFloor, scanRateFloor: d.gates.scanRateFloor } };
  return { areas, metrics, rules };
}

export function paramsFromDraft(d: ScoringDraft): ScoringParams {
  return configFromDraft(d);
}

export function scoreWithDraft(values: ShopValues, d: ScoringDraft): ShopResult {
  return scoreShopWith(values, paramsFromDraft(d));
}

/** Plain-words list of what changed between two drafts. */
export function diffScoring(from: ScoringDraft, to: ScoringDraft): string[] {
  const out: string[] = [];
  for (const a of AREAS) {
    if (from.areaWeights[a.id] !== to.areaWeights[a.id]) out.push(`${a.name} weight ${from.areaWeights[a.id]} → ${to.areaWeights[a.id]}`);
  }
  for (const m of METRICS) {
    const a = from.metrics[m.id], b = to.metrics[m.id];
    if (!a || !b) continue;
    if (a.anchors.join() !== b.anchors.join()) out.push(`${m.name} anchors ${a.anchors.join(" / ")} → ${b.anchors.join(" / ")}`);
    if (a.weight !== b.weight) out.push(`${m.name} weight in its area ${a.weight} → ${b.weight}`);
  }
  if (from.gates.qualityFloor !== to.gates.qualityFloor) out.push(`Quality gate ${from.gates.qualityFloor} → ${to.gates.qualityFloor}`);
  if (from.gates.scanRateFloor !== to.gates.scanRateFloor) out.push(`Scan gate ${from.gates.scanRateFloor}% → ${to.gates.scanRateFloor}%`);
  return out;
}

/** Why a draft can't be published, or null. */
export function scoringProblem(d: ScoringDraft): string | null {
  const sum = AREAS.reduce((s, a) => s + (d.areaWeights[a.id] ?? 0), 0);
  if (sum !== 100) return `Area weights add up to ${sum}. They must add up to 100.`;
  for (const m of METRICS) {
    const x = d.metrics[m.id];
    if (!x) return `${m.name} is missing.`;
    if (!x.anchors.every((n) => Number.isFinite(n))) return `${m.name} has an anchor that isn't a number.`;
    const [a, b, c, e] = x.anchors;
    const up = e > a;
    const ordered = up ? a < b && b < c && c <= e : a > b && b > c && c >= e;
    if (!ordered) return `${m.name}: anchors must run from worst to best (scores 0, 60, 90, 100) without doubling back.`;
    if (!(x.weight >= 0)) return `${m.name} weight must be 0 or more.`;
  }
  const g = d.gates;
  if (!(g.qualityFloor >= 0 && g.qualityFloor <= 100)) return "Quality gate must be between 0 and 100.";
  if (!(g.scanRateFloor >= 0 && g.scanRateFloor <= 100)) return "Scan gate must be between 0 and 100.";
  return null;
}

export function levelIndex(name: string | null | undefined) {
  return name ? LEVELS.findIndex((l) => l.name === name) : -1;
}

/* ------------------------------------------------------------------ action-item rules */

export const TRAINING_SOURCES = ["C Suite LMS", "Collision Advice", "I-CAR", "Other link"] as const;
export const EFFORTS: Effort[] = ["Quick win", "Process change", "Needs help"];
export const OWNER_LABELS: Record<Role, string> = {
  owner: "Owner",
  manager: "Manager",
  estimator: "Estimators",
  parts: "Parts",
  frontdesk: "Front desk",
  tech: "Techs",
  marketing: "Marketing",
};

export interface RuleDef {
  metricId: string;
  name: string;
  owner: Role;
  effort: Effort;
  on: boolean;
  trainingSource: string;
  lesson: string;
  trainingLink: string;
  steps: string[];
}

export interface RuleSettings {
  /** Levels up a target aims. */
  jump: number;
  /** Most action items a shop sees at once. */
  max: number;
  /** Hide actions worth less than this ($/mo), for metrics with a money model. */
  minUsd: number;
  /** Flag an action worth more than this % of monthly sales. */
  bigPct: number;
}

export interface RulesData {
  settings: RuleSettings;
  rules: RuleDef[];
}

export const DEFAULT_BIG_PCT = 5;

export function rulesFromCatalog(catalog: readonly TargetDef[], s: Omit<RuleSettings, "bigPct"> & { bigPct?: number }): RulesData {
  return {
    settings: { jump: s.jump, max: s.max, minUsd: s.minUsd, bigPct: s.bigPct ?? DEFAULT_BIG_PCT },
    rules: catalog.map((t) => ({
      metricId: t.metricId,
      name: t.name,
      owner: t.owner,
      effort: t.effort,
      on: t.on !== false,
      trainingSource: t.trainingSource ?? "C Suite LMS",
      lesson: t.lesson ?? METRICS.find((m) => m.id === t.metricId)?.lesson ?? "",
      trainingLink: t.trainingLink ?? "",
      steps: t.steps ?? [],
    })),
  };
}

export function catalogFromRules(r: RulesData): TargetDef[] {
  return r.rules.map((x) => ({
    metricId: x.metricId,
    name: x.name,
    owner: x.owner,
    ownerLabel: OWNER_LABELS[x.owner] ?? x.owner,
    effort: x.effort,
    on: x.on,
    trainingSource: x.trainingSource,
    lesson: x.lesson,
    trainingLink: x.trainingLink,
    steps: x.steps,
  }));
}

export function rulesProblem(r: RulesData): string | null {
  const s = r.settings;
  if (!(s.jump >= 1 && s.jump <= 4)) return "Levels up must be 1 to 4.";
  if (!(s.max >= 1 && s.max <= 6)) return "Most action items must be 1 to 6.";
  if (!(s.minUsd >= 0)) return "Minimum dollars can't be negative.";
  if (!(s.bigPct >= 1 && s.bigPct <= 50)) return "The 'too big' flag must be 1% to 50%.";
  const seen = new Set<string>();
  for (const x of r.rules) {
    if (!x.name.trim()) return "Every rule needs an action name.";
    if (!METRICS.some((m) => m.id === x.metricId)) return `Unknown metric ${x.metricId}.`;
    if (seen.has(x.metricId)) return `Two rules use ${METRICS.find((m) => m.id === x.metricId)?.name}. Keep one rule per metric.`;
    seen.add(x.metricId);
  }
  return null;
}

export function diffRules(from: RulesData, to: RulesData): string[] {
  const out: string[] = [];
  const name = (k: keyof RuleSettings) => ({ jump: "Levels up", max: "Most action items", minUsd: "Minimum $/mo", bigPct: "'Too big' flag %" })[k];
  for (const k of ["jump", "max", "minUsd", "bigPct"] as const) {
    if (from.settings[k] !== to.settings[k]) out.push(`${name(k)} ${from.settings[k]} → ${to.settings[k]}`);
  }
  const before = new Map(from.rules.map((r) => [r.metricId, r]));
  const after = new Map(to.rules.map((r) => [r.metricId, r]));
  for (const r of to.rules) {
    const b = before.get(r.metricId);
    if (!b) out.push(`Added "${r.name}"`);
    else if (JSON.stringify(b) !== JSON.stringify(r)) out.push(`Edited "${r.name}"`);
  }
  for (const r of from.rules) if (!after.has(r.metricId)) out.push(`Removed "${r.name}"`);
  return out;
}

/* ------------------------------------------------------------------ recommendation review */

export interface ReviewedItem extends Suggestion {
  flags: string[];
}

/** The plan a shop sees (top `max`), each item with the reasons staff should look at it. */
export function reviewPlan(
  suggestions: Suggestion[],
  opts: { max: number; bigPct: number; monthlySales: number | null; badMetrics: ReadonlySet<string> },
): ReviewedItem[] {
  const top = suggestions.slice(0, opts.max);
  return top.map((s, i) => {
    const flags: string[] = [];
    if (opts.badMetrics.has(s.metricId)) flags.push("Built on a number we think is wrong (open data problem).");
    if (opts.monthlySales && s.monthly > (opts.monthlySales * opts.bigPct) / 100) {
      flags.push(`Worth $${s.monthly.toLocaleString("en-US")}/mo, more than ${opts.bigPct}% of the shop's monthly sales. Too good to be true?`);
    }
    if (i === 0 && top.length > 1 && top.every((x) => x.owner === top[0].owner)) {
      flags.push(`Every action lands on ${top[0].ownerLabel}. Too much for one person?`);
    }
    return { ...s, flags };
  });
}

/* ------------------------------------------------------------------ experts and messages */

export interface ExpertDef {
  id: string;
  name: string;
  company: string;
  email: string;
  covers: string;
  callLength: string;
  price: string;
  template: string;
  handles: string[];
}

export const FILL_INS = ["shop", "problem", "cause", "note", "price", "call", "expert", "company"] as const;

export function expertLabel(e: Pick<ExpertDef, "name" | "company">) {
  return e.company ? `${e.name}, ${e.company}` : e.name;
}

export function fillTemplate(t: string, v: Record<string, string>) {
  return t.replace(/\{(\w+)\}/g, (m, k: string) => (v[k] != null ? v[k] : m));
}

const lc = (t: string) => (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
const noteBlock = (n: string) => (n.trim() ? `${n.trim()}\n\n` : "");

export interface IssueWords {
  shop: string;
  problem: string;
  cause: string;
  self: string;
}

export function fixStepsMessage(i: IssueWords, note: string) {
  return `Hi ${i.shop} team,\n\n${noteBlock(note)}C Suite noticed something in your numbers: ${lc(i.problem)}\n\nThe usual cause: ${lc(i.cause)}\n\nHow to fix it: ${i.self}\n\nOnce it's fixed your score updates on the next sync. Rather have someone do it with you? Just reply and we'll set it up.\n\nThe C Suite team`;
}

export function expertMessage(e: ExpertDef, i: IssueWords, note: string, price: string) {
  return fillTemplate(e.template, {
    shop: i.shop,
    problem: lc(i.problem),
    cause: lc(i.cause),
    note: noteBlock(note),
    price: price || e.price,
    call: e.callLength,
    expert: e.name,
    company: e.company,
  });
}

export const DEFAULT_EXPERT_TEMPLATE =
  "Hi {shop} team,\n\n{note}This is {expert} with {company}. C Suite flagged something in your numbers: {problem} That usually means {cause}\n\nI help shops fix exactly this. It's one {call} call and I'll do the setup with you. The setup is {price}.\n\nReply with a couple of times that work, or book here: [booking link]\n\n{expert}, {company}";
