/**
 * Live config: what the admin console published, applied to the in-memory
 * config objects that every screen already reads.
 *
 * - Scoring: the highest scoring_config version. If it is above the code's
 *   CODE_CONFIG_VERSION, its anchors, weights and gates are copied into
 *   AREAS / METRICS / RULES and CONFIG_VERSION moves up to it. If the code
 *   version is higher (a developer bumped it), the code wins.
 * - Action-item rules: the highest action_rules_version replaces TARGETS and
 *   the target settings in lib/onboarding/plan-catalog.ts.
 *
 * getDb() calls refreshLiveConfig() at most every 30 seconds per server
 * instance, so a publish reaches every screen within half a minute.
 */
import "server-only";
import type { Db } from "@/lib/db";
import { AREAS, CODE_CONFIG_VERSION, CONFIG_VERSION, METRICS, RULES, setLiveConfigVersion, type Area, type Metric } from "./config";
import { MAX_TARGETS, MIN_TARGET_DOLLARS, TARGETS, TARGET_LEVEL_JUMP, setRuleSettings, type TargetDef } from "@/lib/onboarding/plan-catalog";
import { DEFAULT_BIG_PCT, catalogFromRules, scoringDraftOf, type RulesData, type RuleSettings, type ScoringDraft } from "@/lib/admin/model";

const REFRESH_MS = 30_000;
let lastCheck = 0;
let appliedRules = 0;
let bigPct = DEFAULT_BIG_PCT;

// Code defaults, captured before anything is applied.
const CODE_SCORING: ScoringDraft = scoringDraftOf();
const CODE_TARGETS: TargetDef[] = TARGETS.map((t) => ({ ...t }));
const CODE_SETTINGS = { jump: TARGET_LEVEL_JUMP, max: MAX_TARGETS, minUsd: MIN_TARGET_DOLLARS };

type Gates = { qualityFloor: number; scanRateFloor: number };

function applyScoringDraft(d: ScoringDraft) {
  for (const a of AREAS as Area[]) if (d.areaWeights[a.id] != null) a.weight = d.areaWeights[a.id];
  for (const m of METRICS as Metric[]) {
    const x = d.metrics[m.id];
    if (x) {
      m.weight = x.weight;
      m.anchors = [...x.anchors] as Metric["anchors"];
    }
  }
  const g = RULES.gates as unknown as Gates;
  g.qualityFloor = d.gates.qualityFloor;
  g.scanRateFloor = d.gates.scanRateFloor;
}

/** A stored scoring_config.config (the serialized config.ts objects) as a draft. */
export function draftFromStoredConfig(config: unknown): ScoringDraft | null {
  const c = (typeof config === "string" ? JSON.parse(config) : config) as {
    AREAS?: Area[];
    METRICS?: Metric[];
    RULES?: { gates: Gates };
  } | null;
  if (!c?.AREAS || !c.METRICS || !c.RULES) return null;
  return scoringDraftOf(c.AREAS, c.METRICS, c.RULES);
}

function applyRules(r: RulesData) {
  TARGETS.splice(0, TARGETS.length, ...catalogFromRules(r));
  setRuleSettings(r.settings);
  bigPct = r.settings.bigPct;
}

function resetRules() {
  TARGETS.splice(0, TARGETS.length, ...CODE_TARGETS.map((t) => ({ ...t })));
  setRuleSettings(CODE_SETTINGS);
  bigPct = DEFAULT_BIG_PCT;
}

export function parseJson<T>(v: unknown): T {
  return (typeof v === "string" ? JSON.parse(v) : v) as T;
}

export async function refreshLiveConfig(db: Db, force = false) {
  const now = Date.now();
  if (!force && now - lastCheck < REFRESH_MS) return;
  lastCheck = now;
  try {
    const [s] = await db.query<{ version: number; config: unknown }>(
      "select version, config from scoring_config order by version desc limit 1",
    );
    if (s && s.version > CODE_CONFIG_VERSION) {
      if (s.version !== CONFIG_VERSION) {
        const d = draftFromStoredConfig(s.config);
        if (d) {
          applyScoringDraft(d);
          setLiveConfigVersion(s.version);
        }
      }
    } else if (CONFIG_VERSION !== CODE_CONFIG_VERSION) {
      applyScoringDraft(CODE_SCORING);
      setLiveConfigVersion(CODE_CONFIG_VERSION);
    }

    const [r] = await db.query<{ version: number; data: unknown }>(
      "select version, data from action_rules_version order by version desc limit 1",
    );
    if (r && r.version !== appliedRules) {
      applyRules(parseJson<RulesData>(r.data));
      appliedRules = r.version;
    } else if (!r && appliedRules !== 0) {
      resetRules();
      appliedRules = 0;
    }
  } catch {
    // Tables not there yet (migrations still to run): keep the code defaults.
    lastCheck = 0;
  }
}

/** The live action-item settings, including the review-only "too big" threshold. */
export function liveRuleSettings(): RuleSettings {
  return { jump: TARGET_LEVEL_JUMP, max: MAX_TARGETS, minUsd: MIN_TARGET_DOLLARS, bigPct };
}

export function liveRulesVersion() {
  return appliedRules;
}

export const codeScoring = () => CODE_SCORING;
