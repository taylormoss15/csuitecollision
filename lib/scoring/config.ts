/**
 * C Suite Collision scoring config: the single source of truth for levels,
 * areas, metrics, anchors, weights, gates and stability rules.
 *
 * STATUS: draft v0.1 (Dec 2026). Anchors marked provenance "industry" are
 * grounded in published benchmarks (see docs/demo-build/SCORING.md, Sources).
 * Anchors marked "proposed" are starting points for Taylor and Mike to tune.
 * Change numbers here, never in components.
 */

/**
 * Bump whenever an anchor, weight, gate or rule below changes. Every stored
 * score and self-rating records the version it was computed with (DATA-MODEL rule 3).
 */
export const CODE_CONFIG_VERSION = 1;

/**
 * The live version. Starts as the code version; when the admin console has
 * published a higher version (scoring_config table), lib/scoring/live.ts loads
 * it, copies its anchors, weights and gates into the objects below, and moves
 * this number up. Imports see the change (ES module live binding).
 */
export let CONFIG_VERSION = CODE_CONFIG_VERSION;
/** Only lib/scoring/live.ts calls this. */
export function setLiveConfigVersion(v: number) {
  CONFIG_VERSION = v;
}

export type Direction = "higher" | "lower";
export type AreaId =
  | "financial"
  | "labor"
  | "operations"
  | "estimating"
  | "capture"
  | "marketing"
  | "customer"
  | "quality";

export type Window = "rolling30" | "rolling90" | "closed3mo";
export type Phase = "launch" | "day30" | "day60";
export type Role = "owner" | "manager" | "estimator" | "parts" | "frontdesk" | "tech" | "marketing";

/** Integration ids, described in docs/demo-build/INTEGRATIONS.md */
export type IntegrationId =
  | "estimating" // CCC ONE / Mitchell / Audatex, fallback CIECA BMS/EMS file import
  | "management" // shop management system dates, RO status, tech clocking
  | "rulesEngine" // our own OEM-procedure / P-page / ADAS rules engine
  | "partsPlatforms" // PartsTrader, OEC CollisionLink, CCC Parts
  | "accounting" // QuickBooks Online / Desktop
  | "payroll" // Gusto, ADP, QuickBooks Payroll
  | "phones" // our front-desk phone layer
  | "texting" // our texting / CRM layer
  | "googleBusiness" // Google Business Profile API
  | "listings" // Mike's profile / listings tool
  | "survey" // NPS survey or insurer CSI feed
  | "scanTools" // asTech, Repairify, OEM scan reports
  | "manualLog"; // one-tap logging in our app

export interface Level {
  name: string;
  min: number; // score at or above this earns the level
}

/** Eight levels, absolute thresholds, no curve. Matches the marketing site. */
export const LEVELS: Level[] = [
  { name: "Elite", min: 90 },
  { name: "Premier", min: 80 },
  { name: "Advanced", min: 70 },
  { name: "Established", min: 60 },
  { name: "Progressing", min: 50 },
  { name: "Developing", min: 40 },
  { name: "Foundational", min: 30 },
  { name: "Emerging", min: 0 },
];

export interface Area {
  id: AreaId;
  name: string;
  weight: number; // share of the overall score, all areas sum to 100
  window: Window;
}

export const AREAS: Area[] = [
  { id: "financial", name: "Financial performance", weight: 20, window: "closed3mo" },
  { id: "operations", name: "Operations", weight: 15, window: "rolling30" },
  { id: "estimating", name: "Estimating", weight: 15, window: "rolling90" },
  { id: "labor", name: "Labor", weight: 12, window: "rolling90" },
  { id: "capture", name: "Capture", weight: 12, window: "rolling90" },
  { id: "customer", name: "Customer experience", weight: 10, window: "rolling90" },
  { id: "quality", name: "Repair quality and safety", weight: 8, window: "rolling90" },
  { id: "marketing", name: "Marketing", weight: 8, window: "rolling90" },
];

export interface Metric {
  id: string;
  area: AreaId;
  name: string;
  unit: "%" | "days" | "hrs" | "ratio" | "count" | "min" | "stars" | "score";
  /** Share of the area score. Metrics in an area sum to 100. */
  weight: number;
  /** Raw values that score 0, 60, 90 and 100. Direction is implied by their order. */
  anchors: [number, number, number, number];
  formula: string;
  window: Window;
  /** Below this many ROs (or responses) in the window, freeze the last score and flag "low data". */
  minSample: number;
  sources: IntegrationId[];
  phase: Phase;
  owner: Role;
  provenance: "industry" | "proposed";
  /** What is hard about getting a trustworthy number. */
  dataRisk: string;
  /** Topic of the Mike lesson assigned when this metric turns red. */
  lesson: string;
}

export const METRICS: Metric[] = [
  // ---------------------------------------------------------------- Financial (20)
  {
    id: "total_gp_pct",
    area: "financial",
    name: "Total GP%",
    unit: "%",
    weight: 30,
    anchors: [30, 38, 45, 50],
    formula: "(Total sales − total cost of sales) ÷ total sales × 100, all profit centers",
    window: "closed3mo",
    minSample: 1,
    sources: ["accounting", "management"],
    phase: "day30",
    owner: "owner",
    provenance: "industry",
    dataRisk: "Cost of sales is rarely split by profit center; needs chart-of-accounts setup at onboarding.",
    lesson: "Reading your P&L by profit center",
  },
  {
    id: "net_profit_pct",
    area: "financial",
    name: "Net profit %",
    unit: "%",
    weight: 30,
    anchors: [0, 8, 16, 20],
    formula: "Net operating income ÷ total sales × 100 (before owner add-backs, after market-rate owner salary)",
    window: "closed3mo",
    minSample: 1,
    sources: ["accounting"],
    phase: "day30",
    owner: "owner",
    provenance: "industry",
    dataRisk: "Owner perks mixed into expenses; cash vs accrual books. Only as good as the bookkeeper.",
    lesson: "Overhead control and owner add-backs",
  },
  {
    id: "parts_gp_pct",
    area: "financial",
    name: "Parts GP%",
    unit: "%",
    weight: 15,
    anchors: [18, 25, 32, 36],
    formula: "(Parts sales − true parts cost incl. credits) ÷ parts sales × 100",
    window: "closed3mo",
    minSample: 20,
    sources: ["estimating", "partsPlatforms", "accounting"],
    phase: "day30",
    owner: "parts",
    provenance: "industry",
    dataRisk: "True cost needs vendor invoices; list minus discount on the RO is not real cost.",
    lesson: "Parts margin: discounts, credits and vendor terms",
  },
  {
    id: "billing_leakage_pct",
    area: "financial",
    name: "Billing leakage, % of sales",
    unit: "%",
    weight: 15,
    anchors: [4, 1.5, 0.5, 0.2],
    formula:
      "(Short-pays not pursued + approved supplements never billed + storage/rental not charged) ÷ total sales × 100",
    window: "closed3mo",
    minSample: 20,
    sources: ["management", "accounting"],
    phase: "day30",
    owner: "owner",
    provenance: "proposed",
    dataRisk: "Requires line-by-line match of insurer payments to final bill.",
    lesson: "Closing the billing gap: short-pays and unbilled supplements",
  },
  {
    id: "dso_days",
    area: "financial",
    name: "Days sales outstanding",
    unit: "days",
    weight: 10,
    anchors: [45, 25, 12, 7],
    formula: "Average accounts receivable ÷ total sales × days in period",
    window: "closed3mo",
    minSample: 1,
    sources: ["accounting"],
    phase: "day30",
    owner: "owner",
    provenance: "proposed",
    dataRisk: "Management system A/R and QuickBooks A/R often disagree.",
    lesson: "Collections rhythm",
  },

  // ---------------------------------------------------------------- Labor (12)
  {
    id: "hours_per_tech_day",
    area: "labor",
    name: "Hours produced per tech per day",
    unit: "hrs",
    weight: 40,
    anchors: [4, 7, 10, 12],
    formula: "Labor hours produced (flagged on delivered ROs) ÷ tech-days worked",
    window: "rolling90",
    minSample: 20,
    sources: ["management", "payroll"],
    phase: "day60",
    owner: "manager",
    provenance: "proposed",
    dataRisk: "Many shops don't clock techs to ROs; flat-rate shops know flagged hours, not hours worked.",
    lesson: "Tech capacity and dispatching",
  },
  {
    id: "direct_labor_cost_pct",
    area: "labor",
    name: "Direct labor cost, % of sales",
    unit: "%",
    weight: 30,
    anchors: [30, 22, 18, 16],
    formula: "(Tech, painter and helper wages + payroll taxes + benefits) ÷ total sales × 100",
    window: "closed3mo",
    minSample: 1,
    sources: ["payroll", "accounting"],
    phase: "day30",
    owner: "owner",
    provenance: "industry",
    dataRisk: "Payroll must be split direct vs indirect at onboarding.",
    lesson: "Pay plans that reward the right work",
  },
  {
    id: "labor_gp_pct",
    area: "labor",
    name: "Labor GP%",
    unit: "%",
    weight: 30,
    anchors: [40, 55, 65, 70],
    formula: "(Labor sales − direct labor cost) ÷ labor sales × 100 (body, paint, frame, mech)",
    window: "closed3mo",
    minSample: 1,
    sources: ["accounting", "payroll", "management"],
    phase: "day30",
    owner: "owner",
    provenance: "industry",
    dataRisk: "Chart of accounts usually not split by labor type.",
    lesson: "Labor margin and effective labor rate",
  },

  // ---------------------------------------------------------------- Operations (15)
  {
    id: "touch_time",
    area: "operations",
    name: "Touch time",
    unit: "hrs",
    weight: 35,
    anchors: [1.5, 3.0, 4.5, 5.5],
    formula: "Σ labor hours on delivered ROs ÷ Σ business days from repair start to repair complete",
    window: "rolling30",
    minSample: 20,
    sources: ["management", "estimating"],
    phase: "launch",
    owner: "manager",
    provenance: "industry",
    dataRisk: "'Repair start' date is often blank or back-filled; touch time is garbage without it.",
    lesson: "Running the daily production meeting",
  },
  {
    id: "key_to_key_days",
    area: "operations",
    name: "Key-to-key days (severity adjusted)",
    unit: "days",
    weight: 25,
    anchors: [18, 10, 6, 4.5],
    formula:
      "Mean calendar days vehicle-in to delivered, per severity band (<10, 10–20, 20–40, 40+ labor hrs), re-weighted to a standard band mix",
    window: "rolling30",
    minSample: 20,
    sources: ["management", "estimating"],
    phase: "launch",
    owner: "manager",
    provenance: "industry",
    dataRisk: "Total-loss and customer-delay ROs must be excluded or they skew the mean.",
    lesson: "Scheduling by labor hours, not drop-off",
  },
  {
    id: "wip_ratio",
    area: "operations",
    name: "WIP ratio",
    unit: "ratio",
    weight: 15,
    anchors: [16, 10, 6, 4],
    formula: "Average cars on site (in, not delivered) ÷ average cars delivered per business day",
    window: "rolling30",
    minSample: 20,
    sources: ["management"],
    phase: "launch",
    owner: "manager",
    provenance: "industry",
    dataRisk: "Cars parked waiting on customer pickup inflate WIP; status must be clean.",
    lesson: "Limiting cars in progress",
  },
  {
    id: "parts_accuracy_pct",
    area: "operations",
    name: "Parts accuracy",
    unit: "%",
    weight: 15,
    anchors: [60, 80, 95, 98],
    formula: "ROs with no reorder or return after the locked blueprint ÷ ROs delivered × 100",
    window: "rolling30",
    minSample: 20,
    sources: ["partsPlatforms", "estimating"],
    phase: "day30",
    owner: "parts",
    provenance: "proposed",
    dataRisk: "Needs a 'blueprint locked' timestamp, which most shops don't record.",
    lesson: "Blueprint-driven parts ordering",
  },
  {
    id: "credits_over_30_pct",
    area: "operations",
    name: "Credits over 30 days, % of monthly parts buys",
    unit: "%",
    weight: 10,
    anchors: [10, 4, 1, 0],
    formula: "Open vendor credits older than 30 days ($) ÷ trailing-month parts purchases ($) × 100",
    window: "rolling30",
    minSample: 1,
    sources: ["partsPlatforms", "accounting"],
    phase: "day30",
    owner: "parts",
    provenance: "proposed",
    dataRisk: "Credits live in three places and nobody reconciles them.",
    lesson: "Weekly credit reconciliation",
  },

  // ---------------------------------------------------------------- Estimating (15)
  {
    id: "supplement_ratio_pct",
    area: "estimating",
    name: "Supplement ratio after blueprint",
    unit: "%",
    weight: 40,
    anchors: [35, 15, 5, 2],
    formula:
      "Σ (final invoice − locked blueprint estimate) ÷ Σ final invoice × 100; per-RO contribution capped at the 95th percentile",
    window: "rolling90",
    minSample: 20,
    sources: ["estimating"],
    phase: "launch",
    owner: "estimator",
    provenance: "industry",
    dataRisk: "Must identify which estimate version was the locked blueprint.",
    lesson: "Full teardown and blueprinting",
  },
  {
    id: "post_production_supp_pct",
    area: "estimating",
    name: "ROs supplemented after production starts",
    unit: "%",
    weight: 25,
    anchors: [60, 30, 10, 5],
    formula: "ROs with any supplement dated after repair start ÷ ROs delivered × 100",
    window: "rolling90",
    minSample: 20,
    sources: ["estimating", "management"],
    phase: "launch",
    owner: "estimator",
    provenance: "proposed",
    dataRisk: "Depends on the repair-start date being real.",
    lesson: "Finding hidden damage before parts are ordered",
  },
  {
    id: "leakage_capture_pct",
    area: "estimating",
    name: "Leakage capture rate",
    unit: "%",
    weight: 35,
    anchors: [40, 70, 92, 97],
    formula: "Flagged required operations that appear on the final bill ÷ flagged required operations × 100",
    window: "rolling90",
    minSample: 20,
    sources: ["estimating", "rulesEngine"],
    phase: "launch",
    owner: "estimator",
    provenance: "proposed",
    dataRisk: "Easy data, hard IP: the rules engine is the product.",
    lesson: "Not-included operations and P-pages",
  },

  // ---------------------------------------------------------------- Capture (12)
  {
    id: "close_rate_pct",
    area: "capture",
    name: "Estimate close rate (customer-pay and walk-in)",
    unit: "%",
    weight: 40,
    anchors: [20, 40, 60, 70],
    formula: "Estimates converted to ROs within 30 days ÷ estimates written (excl. DRP assignments) × 100",
    window: "rolling90",
    minSample: 20,
    sources: ["estimating", "management"],
    phase: "launch",
    owner: "estimator",
    provenance: "proposed",
    dataRisk: "Varies by market and DRP mix; Mike should set these anchors first.",
    lesson: "Selling the estimate",
  },
  {
    id: "calls_answered_pct",
    area: "capture",
    name: "Inbound calls answered live (business hours)",
    unit: "%",
    weight: 30,
    anchors: [60, 85, 97, 99],
    formula: "Inbound calls answered by a person within 4 rings ÷ inbound calls during business hours × 100",
    window: "rolling90",
    minSample: 50,
    sources: ["phones"],
    phase: "day60",
    owner: "frontdesk",
    provenance: "proposed",
    dataRisk: "Only measurable if we own (or integrate with) the phone layer.",
    lesson: "Answering every call",
  },
  {
    id: "followup_48h_pct",
    area: "capture",
    name: "Unsold estimates followed up within 48 hrs",
    unit: "%",
    weight: 15,
    anchors: [0, 50, 95, 100],
    formula: "Unsold estimates with a logged follow-up within 48 hrs ÷ unsold estimates × 100",
    window: "rolling90",
    minSample: 10,
    sources: ["texting", "estimating"],
    phase: "day60",
    owner: "estimator",
    provenance: "proposed",
    dataRisk: "Follow-ups by personal phone are invisible.",
    lesson: "Estimate follow-up cadence",
  },
  {
    id: "lead_response_min",
    area: "capture",
    name: "Response time to web and text leads",
    unit: "min",
    weight: 15,
    anchors: [240, 60, 5, 2],
    formula: "Median business-hours minutes from lead received to first human reply",
    window: "rolling90",
    minSample: 10,
    sources: ["texting"],
    phase: "day60",
    owner: "frontdesk",
    provenance: "proposed",
    dataRisk: "Leads arriving outside our texting layer are not seen.",
    lesson: "Speed to lead",
  },

  // ---------------------------------------------------------------- Marketing (8)
  {
    id: "reviews_per_100",
    area: "marketing",
    name: "New reviews per 100 delivered ROs",
    unit: "count",
    weight: 30,
    anchors: [1, 8, 20, 30],
    formula: "New Google reviews in window ÷ ROs delivered in window × 100",
    window: "rolling90",
    minSample: 20,
    sources: ["googleBusiness", "management"],
    phase: "launch",
    owner: "marketing",
    provenance: "proposed",
    dataRisk: "Google Business Profile API access requires the shop to grant it.",
    lesson: "Asking for the review at delivery",
  },
  {
    id: "google_rating",
    area: "marketing",
    name: "Google rating",
    unit: "stars",
    weight: 25,
    anchors: [3.8, 4.5, 4.8, 4.9],
    formula: "Current average Google star rating",
    window: "rolling90",
    minSample: 10,
    sources: ["googleBusiness"],
    phase: "launch",
    owner: "marketing",
    provenance: "proposed",
    dataRisk: "Low.",
    lesson: "Turning service recovery into reviews",
  },
  {
    id: "listing_accuracy_pct",
    area: "marketing",
    name: "Listing accuracy",
    unit: "%",
    weight: 25,
    anchors: [50, 80, 98, 100],
    formula: "Directories with correct name, address, phone and hours ÷ directories checked × 100",
    window: "rolling90",
    minSample: 1,
    sources: ["listings"],
    phase: "launch",
    owner: "marketing",
    provenance: "proposed",
    dataRisk: "Depends on Mike's profile tool coverage.",
    lesson: "Cleaning up your listings",
  },
  {
    id: "review_response_pct",
    area: "marketing",
    name: "Review response rate",
    unit: "%",
    weight: 20,
    anchors: [0, 50, 95, 100],
    formula: "Reviews with an owner reply within 7 days ÷ reviews received × 100",
    window: "rolling90",
    minSample: 5,
    sources: ["googleBusiness"],
    phase: "launch",
    owner: "marketing",
    provenance: "proposed",
    dataRisk: "Low.",
    lesson: "Responding to reviews",
  },

  // ---------------------------------------------------------------- Customer experience (10)
  {
    id: "promise_hit_pct",
    area: "customer",
    name: "Delivered by first promised date",
    unit: "%",
    weight: 40,
    anchors: [50, 80, 95, 98],
    formula: "ROs delivered on or before the FIRST promise date (snapshotted) ÷ ROs delivered × 100",
    window: "rolling90",
    minSample: 20,
    sources: ["management"],
    phase: "launch",
    owner: "manager",
    provenance: "proposed",
    dataRisk: "Promise dates get overwritten; we must snapshot the first one.",
    lesson: "Setting a promise date you can keep",
  },
  {
    id: "update_compliance_pct",
    area: "customer",
    name: "Status-update compliance",
    unit: "%",
    weight: 25,
    anchors: [30, 70, 95, 100],
    formula: "Scheduled customer updates sent on time ÷ scheduled updates due × 100",
    window: "rolling90",
    minSample: 20,
    sources: ["texting"],
    phase: "day60",
    owner: "frontdesk",
    provenance: "proposed",
    dataRisk: "Only measurable through our texting layer.",
    lesson: "Proactive status updates",
  },
  {
    id: "nps",
    area: "customer",
    name: "NPS",
    unit: "score",
    weight: 20,
    anchors: [0, 50, 80, 90],
    formula: "% promoters (9–10) − % detractors (0–6)",
    window: "rolling90",
    minSample: 30,
    sources: ["survey"],
    phase: "day60",
    owner: "owner",
    provenance: "proposed",
    dataRisk: "Insurer CSI feeds are hard to get; our own survey needs response volume.",
    lesson: "Delivery experience",
  },
  {
    id: "status_calls_per_ro",
    area: "customer",
    name: "Inbound status calls per RO",
    unit: "count",
    weight: 15,
    anchors: [5, 2, 0.5, 0.2],
    formula: "Inbound 'where's my car?' calls ÷ open ROs in window",
    window: "rolling90",
    minSample: 20,
    sources: ["phones"],
    phase: "day60",
    owner: "frontdesk",
    provenance: "proposed",
    dataRisk: "Requires call classification on our phone layer.",
    lesson: "Getting ahead of status calls",
  },

  // ---------------------------------------------------------------- Quality and safety (8)
  {
    id: "calibration_capture_pct",
    area: "quality",
    name: "Calibration capture rate",
    unit: "%",
    weight: 30,
    anchors: [40, 75, 95, 99],
    formula: "Required calibrations billed ÷ required calibrations (VIN decode + OEM rules + estimate lines) × 100",
    window: "rolling90",
    minSample: 10,
    sources: ["estimating", "rulesEngine", "scanTools"],
    phase: "launch",
    owner: "estimator",
    provenance: "proposed",
    dataRisk: "VIN decode is imperfect on trim and options; 'required' is our call.",
    lesson: "ADAS: which repairs trigger which calibrations",
  },
  {
    id: "scan_rate_pct",
    area: "quality",
    name: "Pre/post scan rate",
    unit: "%",
    weight: 25,
    anchors: [50, 85, 99, 100],
    formula: "Delivered ROs with both pre- and post-repair scan lines (or reports) ÷ eligible ROs delivered × 100",
    window: "rolling90",
    minSample: 20,
    sources: ["estimating", "scanTools"],
    phase: "launch",
    owner: "estimator",
    provenance: "proposed",
    dataRisk: "A scan line on the estimate is not proof the scan happened; scan-tool reports are.",
    lesson: "Scanning every car",
  },
  {
    id: "comeback_rate_pct",
    area: "quality",
    name: "90-day comeback rate",
    unit: "%",
    weight: 25,
    anchors: [6, 2.5, 1, 0.5],
    formula: "Delivered ROs that return within 90 days for workmanship ÷ ROs delivered × 100",
    window: "rolling90",
    minSample: 30,
    sources: ["manualLog", "management"],
    phase: "day60",
    owner: "manager",
    provenance: "proposed",
    dataRisk: "No system captures it; infer from repeat VINs, confirm with one-tap logging.",
    lesson: "Quality checks between departments",
  },
  {
    id: "rework_hours_pct",
    area: "quality",
    name: "Internal rework hours, % of hours produced",
    unit: "%",
    weight: 20,
    anchors: [8, 4, 1.5, 0.5],
    formula: "Logged internal rework hours ÷ labor hours produced × 100",
    window: "rolling90",
    minSample: 20,
    sources: ["manualLog"],
    phase: "day60",
    owner: "manager",
    provenance: "proposed",
    dataRisk: "Manual logging only.",
    lesson: "Catching it before delivery",
  },
];

/** Roll-up, gate and stability rules. See docs/demo-build/SCORING.md. */
export const RULES = {
  anchorScores: [0, 60, 90, 100] as const,
  /** An area is scored only when metrics with data cover this share of its weight. */
  areaMinCoverage: 0.5,
  /** Overall ranking is "Provisional" until this share of total weight is scored. */
  overallMinCoverageForFinal: 0.7,
  gates: {
    /** Quality and safety below this caps the overall level at Advanced. */
    qualityFloor: 60,
    qualityCapLevel: "Advanced",
    /** Scan rate below this bars Elite (cap at Premier). */
    scanRateFloor: 95,
    scanCapLevel: "Premier",
  },
  stability: {
    /** Consecutive weekly checks at/above a threshold to earn a level. */
    promoteWeeks: 2,
    /** Points below the threshold that count as "falling". */
    demoteBuffer: 3,
    /** Consecutive weekly checks below (threshold − buffer) before the level is lost. */
    demoteWeeks: 4,
    /** Never drop more than one level in this many weeks. */
    maxOneDropPerWeeks: 4,
    /** Per-RO contribution cap for dollar-weighted metrics. */
    outlierPercentile: 95,
  },
  pulse: {
    window: "rolling30" as Window,
    /** Pulse change (points vs 30 days ago) that triggers a warning. */
    warnDelta: -5,
  },
} as const;
