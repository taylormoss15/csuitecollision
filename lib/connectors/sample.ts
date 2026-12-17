/**
 * Sample data the stub connectors "pull" until real vendor access exists.
 * Every number is fictional (the Ridgeline sample shop) and every screen that
 * shows it carries a sample-data label.
 */
import { SAMPLE_SHOPS } from "@/lib/scoring/sample-shops";

const ridgeline = SAMPLE_SHOPS.find((s) => s.id === "ridgeline")!;

/**
 * The sample shop leaves some metrics empty (it has no phone or survey data).
 * When a shop connects a system that feeds them, the stub fills these typical
 * values so the score matches the coverage meter.
 */
const FILL: Record<string, number> = {
  calls_answered_pct: 78,
  followup_48h_pct: 40,
  lead_response_min: 95,
  update_compliance_pct: 58,
  nps: 52,
  status_calls_per_ro: 2.4,
  comeback_rate_pct: 2.2,
  rework_hours_pct: 3.1,
};
export const SAMPLE_VALUES: Partial<Record<string, number | null>> = Object.fromEntries(
  Object.entries({ ...FILL, ...ridgeline.values }).map(([k, v]) => [k, v ?? FILL[k] ?? null]),
);
export const SAMPLE_PROFILE = ridgeline.profile;

/** What a first sync of each category reads (for the "crunching" progress rows). */
export const SAMPLE_PULL: Record<string, { what: string; count: number }[]> = {
  estimating: [
    { what: "estimates (90 days)", count: 1684 },
    { what: "estimate lines checked against OEM procedures", count: 21440 },
  ],
  management: [{ what: "repair orders (90 days)", count: 412 }],
  finance: [{ what: "ledger lines (3 closed months)", count: 3920 }],
  hr: [{ what: "payroll records", count: 14 }],
  parts: [{ what: "parts orders", count: 1210 }],
  phones: [{ what: "calls (90 days)", count: 2140 }],
  texting: [{ what: "reviews and messages", count: 186 }],
  scans: [{ what: "scan reports", count: 318 }],
  training: [],
};

/** Setup problems the stub "finds" in each category's data, with evidence. */
export const SAMPLE_ISSUES: Record<string, { type: string; evidence: string }[]> = {
  finance: [
    { type: "costs_not_split", evidence: "All parts, labor and paint costs sit in one cost-of-sales account." },
    { type: "owner_expenses_mixed", evidence: "23 transactions in 90 days look personal (vehicle, phone, travel)." },
  ],
  management: [
    { type: "repair_start_missing", evidence: "62% of repair orders have no repair start date." },
    { type: "techs_not_clocked", evidence: "No time-clock entries in 90 days." },
  ],
};
