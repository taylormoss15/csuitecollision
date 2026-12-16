/**
 * "We can measure N% of your scorecard". Uses scoreShop() itself, so the meter
 * and the real score can never disagree about what counts.
 */
import { METRICS, type IntegrationId } from "@/lib/scoring/config";
import { scoreShop } from "@/lib/scoring/engine";
import { feedsOf } from "./providers";

/** Feeds that are ours and always on: the estimate audit rules, listings tool, one-tap logging. */
export const ALWAYS_ON: IntegrationId[] = ["rulesEngine", "listings", "manualLog"];

export interface ConnLike {
  provider: string;
  status: string;
}

/** Statuses that mean data is flowing (or will on the next sync). "Ours" products are stored as connected. */
export const LIVE = new Set(["connected", "uploaded"]);

export function availableFeeds(conns: ConnLike[]): Set<IntegrationId> {
  const s = new Set<IntegrationId>(ALWAYS_ON);
  for (const c of conns) if (LIVE.has(c.status)) for (const f of feedsOf(c.provider)) s.add(f);
  return s;
}

/** A metric is measurable when its primary source is available. */
export const measurable = (metricId: string, feeds: Set<IntegrationId>) => {
  const m = METRICS.find((x) => x.id === metricId);
  return !!m && feeds.has(m.sources[0]);
};

export function coverageOf(feeds: Set<IntegrationId>): number {
  const values = Object.fromEntries(METRICS.map((m) => [m.id, feeds.has(m.sources[0]) ? 1 : null]));
  return scoreShop(values).coverage;
}

export const FEED_LABEL: Record<IntegrationId, string> = {
  estimating: "estimating",
  management: "your management system",
  rulesEngine: "the estimate checker",
  partsPlatforms: "parts ordering",
  accounting: "your books",
  payroll: "payroll",
  phones: "phones",
  texting: "customer texting",
  googleBusiness: "Google Business Profile",
  listings: "listings",
  survey: "a customer survey",
  scanTools: "scans and calibrations",
  manualLog: "one-tap logging",
};
