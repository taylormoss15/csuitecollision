/**
 * What the wizard can suggest. EDIT FREELY (Taylor and Mike own the words).
 *
 * TARGETS: metrics we can set a 90-day target on, with a plain name, the role
 * that owns it and an effort tag. The "to" value is computed: the metric's
 * value `levelJump` levels above where the shop is today (from the anchors in
 * lib/scoring/config.ts). Dollars come from lib/scoring/leaks.ts. The lesson is
 * the metric's `lesson` in config.
 *
 * DATA_ISSUES: things we can see in the data but can't measure correctly until
 * they're set up right, each with a self-serve and an expert fix.
 */
import type { Role } from "@/lib/scoring/config";

export type Effort = "Quick win" | "Process change" | "Needs help";

export interface TargetDef {
  metricId: string;
  name: string;
  owner: Role;
  ownerLabel: string;
  effort: Effort;
}

/** How many levels up a 90-day target aims (2 = a stretch, but reachable). */
export const TARGET_LEVEL_JUMP = 2;
/** Max active targets at once. */
export const MAX_TARGETS = 3;

export const TARGETS: TargetDef[] = [
  { metricId: "leakage_capture_pct", name: "Bill every required operation", owner: "estimator", ownerLabel: "Estimators", effort: "Quick win" },
  { metricId: "post_production_supp_pct", name: "Find hidden damage before parts are ordered", owner: "estimator", ownerLabel: "Estimators", effort: "Process change" },
  { metricId: "supplement_ratio_pct", name: "Write a complete blueprint the first time", owner: "estimator", ownerLabel: "Estimators", effort: "Process change" },
  { metricId: "parts_gp_pct", name: "Win back parts margin", owner: "parts", ownerLabel: "Parts", effort: "Process change" },
  { metricId: "touch_time", name: "Keep cars moving", owner: "manager", ownerLabel: "Manager", effort: "Process change" },
  { metricId: "calibration_capture_pct", name: "Bill every calibration", owner: "estimator", ownerLabel: "Estimators", effort: "Quick win" },
  { metricId: "promise_hit_pct", name: "Keep the promise date", owner: "manager", ownerLabel: "Manager", effort: "Process change" },
  { metricId: "billing_leakage_pct", name: "Collect every dollar you billed", owner: "owner", ownerLabel: "Owner", effort: "Quick win" },
];

export interface DataIssueDef {
  type: string;
  title: string;
  /** Category whose data shows the problem. */
  category: string;
  blocks: string[]; // metric ids
  blocksLabel: string;
  self: string;
  help: string;
}

export const DATA_ISSUES: DataIssueDef[] = [
  {
    type: "costs_not_split",
    title: "Costs aren't split by department",
    category: "finance",
    blocks: ["total_gp_pct", "parts_gp_pct", "labor_gp_pct"],
    blocksLabel: "Total GP%, parts GP%, labor GP%",
    self: "Follow our chart-of-accounts guide (about 2 hours)",
    help: "We connect you with a collision-savvy bookkeeper",
  },
  {
    type: "owner_expenses_mixed",
    title: "Owner expenses mixed into the business",
    category: "finance",
    blocks: ["net_profit_pct"],
    blocksLabel: "Net profit %",
    self: "Tag them in your books with our checklist",
    help: "Bookkeeper cleanup",
  },
  {
    type: "cash_basis_books",
    title: "Books are on a cash basis",
    category: "finance",
    blocks: ["dso_days", "net_profit_pct"],
    blocksLabel: "Days sales outstanding, net profit %",
    self: "Ask your CPA to switch reports to accrual",
    help: "We connect you with a CPA who knows collision",
  },
  {
    type: "repair_start_missing",
    title: "Repair start date missing",
    category: "management",
    blocks: ["touch_time", "post_production_supp_pct"],
    blocksLabel: "Touch time, post-production supplements",
    self: "Set repair start at the morning meeting (Mike lesson)",
    help: "We train your manager on a call",
  },
  {
    type: "techs_not_clocked",
    title: "Techs aren't clocked to repair orders",
    category: "management",
    blocks: ["hours_per_tech_day", "labor_gp_pct"],
    blocksLabel: "Hours per tech, labor efficiency",
    self: "Turn on tech clocking in your management system",
    help: "We set it up with your manager",
  },
  {
    type: "blueprint_not_marked",
    title: "Blueprint version not marked",
    category: "estimating",
    blocks: ["supplement_ratio_pct"],
    blocksLabel: "Supplement ratio after blueprint",
    self: "Add a lock-blueprint step to the estimator routine",
    help: "We walk your estimators through it",
  },
];
