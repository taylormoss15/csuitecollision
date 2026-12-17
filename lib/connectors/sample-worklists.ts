/**
 * Sample work lists for the role screens (stalled cars, estimates waiting for
 * the checker, open credits, customers to update, short-pays, tech hours).
 * Fictional, for stub mode only: every screen that shows them says so.
 * The real lists come from repair_order, audit_finding, vendor_credit,
 * message and ledger rows once the CCC, parts and QuickBooks connectors land.
 */

export interface WorkList {
  title: string;
  cols: string[];
  rows: string[][];
  /** Shown under the list, e.g. "and 10 more ($5,705)". */
  more?: string;
}

export const SAMPLE_WORKLISTS: Record<string, WorkList> = {
  stalled: {
    title: "Stalled cars",
    cols: ["RO", "Vehicle", "Stage", "Stalled", "Why", "Who moves it"],
    rows: [
      ["24088", "2021 Silverado", "Body", "4 days", "Supplement waiting on approval", "Estimator"],
      ["24102", "2019 RAV4", "Parts hold", "3 days", "Back-ordered headlamp", "Parts"],
      ["24095", "2022 Model 3", "Paint done", "2 days", "Calibration not scheduled", "Manager"],
      ["24110", "2020 F-150", "Teardown", "2 days", "Blueprint not signed off", "Estimator"],
      ["24071", "2018 Camry", "Reassembly", "1 day", "Missing clips", "Parts"],
    ],
  },
  checker: {
    title: "Estimates waiting for the checker",
    cols: ["RO", "Vehicle", "Estimate", "Checker found", "Missing"],
    rows: [
      ["24127", "2022 Tacoma", "$9,950", "+$1,080", "Pre and post scan, front radar calibration"],
      ["24131", "2023 CR-V", "$6,840", "+$412", "Corrosion protection, seam sealer, test fit"],
      ["24125", "2020 Equinox", "$2,480", "+$96", "Clean and retape"],
      ["24129", "2021 Altima", "$3,210", "$0", "Nothing missing"],
    ],
  },
  credits: {
    title: "Open credits, oldest first",
    cols: ["Vendor", "Part", "RO", "Age", "Amount"],
    rows: [
      ["Vendor A", "Front bumper cover, wrong trim", "23961", "58 days", "$1,240"],
      ["Vendor A", "Headlamp assembly, damaged", "23988", "51 days", "$860"],
      ["Vendor B", "Fender, wrong side", "24012", "44 days", "$410"],
      ["Vendor C", "Radar bracket, not needed", "24030", "37 days", "$185"],
    ],
    more: "and 10 more ($5,705)",
  },
  updates: {
    title: "Customers due an update today",
    cols: ["Customer", "Vehicle", "Stage", "Promised", "Last update"],
    rows: [
      ["Maria G.", "2021 Silverado", "Waiting on approval", "Fri", "3 days ago"],
      ["Tom H.", "2019 RAV4", "Parts hold", "Thu", "2 days ago"],
      ["Lena P.", "2022 Model 3", "Calibration", "Tomorrow", "Yesterday"],
      ["Ray S.", "2020 F-150", "Teardown", "Next Tue", "2 days ago"],
      ["Ana K.", "2018 Camry", "Reassembly", "Today", "Yesterday"],
    ],
  },
  shortpays: {
    title: "Short-pays to chase",
    cols: ["Payer", "RO", "Billed", "Paid", "Short", "Age"],
    rows: [
      ["Carrier A", "23944", "$7,820", "$7,105", "$715", "41 days"],
      ["Carrier B", "23970", "$4,410", "$3,690", "$720", "33 days"],
      ["Carrier A", "24005", "$12,300", "$11,240", "$1,060", "26 days"],
      ["Carrier C", "24019", "$3,980", "$3,610", "$370", "21 days"],
    ],
    more: "and 5 more ($3,255)",
  },
  hours: {
    title: "Your hours this week",
    cols: ["Day", "Hours", "Target"],
    rows: [
      ["Monday", "8.4", "8.0"],
      ["Tuesday", "9.1", "8.0"],
      ["Wednesday", "7.7", "8.0"],
      ["Thursday", "6.2 so far", "8.0"],
    ],
  },
};

/** Which list each role's screen leads with. */
export const ROLE_WORKLIST: Record<string, keyof typeof SAMPLE_WORKLISTS> = {
  manager: "stalled",
  regional: "stalled",
  estimator: "checker",
  parts: "credits",
  front_desk: "updates",
  bookkeeper: "shortpays",
  tech: "hours",
  painter: "hours",
};

/** Month-to-date production for the owner home (dollars and cars delivered). */
export const SAMPLE_PRODUCTION = { workDay: 11, workDays: 21, deliveredDollars: 284_600, deliveredCars: 68, gapCars: 4, gapDollars: 31_900 };

/** This week's findings for Insights (fictional; the real ones come from the findings engine). */
export const SAMPLE_FINDINGS: { area: string; tone: "warn" | "bad" | "ok"; title: string; body: string }[] = [
  { area: "Estimating", tone: "warn", title: "One estimator writes most of the late supplements", body: "Supplement ratio after blueprint ranges from 11% to 22% across your three estimators. Top shops run under 5%. Pairing the highest with the lowest on teardown for two weeks is the cheapest fix." },
  { area: "Parts", tone: "warn", title: "$8,400 in parts credits are over 30 days old", body: "14 returns across 3 vendors. Two vendors stop honoring credits after 60 days; $2,100 of these pass that line in three weeks." },
  { area: "Marketing", tone: "ok", title: "Reviews are up, replies are not", body: "11 new Google reviews this month, the best month this year, but only 4 got a reply. Replying to all of them is the quickest Marketing point." },
  { area: "Customer", tone: "bad", title: "28% of cars miss the first promise date", body: "Most misses are parts-related and start with a supplement after production starts." },
];
