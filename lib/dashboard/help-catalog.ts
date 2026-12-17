/**
 * Outside help the action plan can recommend. EDIT FREELY (Taylor and Mike own
 * the words and the prices). Each entry says when it applies; the plan shows
 * only the ones that fit the shop, and "Get an introduction" logs the request.
 */
import type { IntegrationId } from "@/lib/scoring/config";

export interface HelpDef {
  id: string;
  title: string;
  why: string;
  who: string;
  cost: string;
  unlocks: string;
  applies: (s: { values: Record<string, number>; feeds: Set<IntegrationId>; issues: Set<string> }) => boolean;
}

export const HELP: HelpDef[] = [
  {
    id: "bookkeeper",
    title: "Get your books corrected",
    why: "Total GP% and net profit are only as good as the books. Costs that aren't split by department, or owner expenses mixed in, make the Financial score an estimate.",
    who: "A bookkeeper who knows collision",
    cost: "About $1,500 one-time cleanup, then about $600 a month",
    unlocks: "A Financial score you can trust; often finds 2 to 4 points of hidden margin",
    applies: ({ issues }) => issues.has("costs_not_split") || issues.has("owner_expenses_mixed") || issues.has("cash_basis_books"),
  },
  {
    id: "adas_partner",
    title: "Add an ADAS calibration partner",
    why: "Required calibrations that go unbilled or unperformed are lost margin and liability.",
    who: "A mobile calibration provider",
    cost: "Per job, billed on the repair order",
    unlocks: "Calibration capture toward 95%; keeps the safety gate off your level",
    applies: ({ values }) => values.calibration_capture_pct != null && values.calibration_capture_pct < 90,
  },
  {
    id: "phone_coverage",
    title: "Cover the phones at lunch and after hours",
    why: "Missed calls are estimates you never see. We can't score Capture until phones are connected.",
    who: "An answering service or AI receptionist",
    cost: "About $300 to $800 a month",
    unlocks: "Calls answered live toward 97%, and a Capture score",
    applies: ({ feeds }) => !feeds.has("phones"),
  },
  {
    id: "production_coach",
    title: "Bring in a production coach for 30 days",
    why: "Low touch time and too many cars in progress usually come from how the day is run, not effort.",
    who: "A collision production coach",
    cost: "About $2,500 to $5,000 for a 30-day engagement",
    unlocks: "Touch time and WIP ratio toward top-shop levels",
    applies: ({ values }) => values.touch_time != null && values.touch_time < 3,
  },
];
