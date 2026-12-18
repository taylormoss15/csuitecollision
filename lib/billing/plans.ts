/**
 * Plans shown on "Start your free trial". EDIT FREELY: prices here are display
 * copy; with Stripe on, the amount actually charged comes from the Stripe Price
 * whose id is in the env var named by `stripePriceEnv`.
 *
 * Pricing decided by Taylor (Dec 17): the scorecard is free for good; the
 * insights (leak list, owners, plan, lessons, follow-up) are paid. Pilot shops
 * get 2–3 free months, then $399/mo. The standard C-Suite price is $999/mo.
 * MSO per-location pricing was not revisited and is unchanged.
 */
export type PlanId = "scorecard_free" | "csuite" | "mso";

export interface Plan {
  id: PlanId;
  name: string;
  priceCents: number;
  per: string;
  perLocation?: boolean;
  recommended?: boolean;
  stripePriceEnv?: string;
  /** Pilot shops pay this instead of priceCents (see PILOT). */
  pilotPriceCents?: number;
  stripePilotPriceEnv?: string;
  lines: string[];
}

export const PLANS: Plan[] = [
  {
    id: "scorecard_free",
    name: "Scorecard",
    priceCents: 0,
    per: " free for good",
    lines: ["Your score and level in all 8 areas", "Your guesses vs your 90-day numbers", "Shop TV scoreboard", "Your #1 leak in dollars"],
  },
  {
    id: "csuite",
    name: "C-Suite",
    priceCents: 99900,
    per: "/mo",
    recommended: true,
    stripePriceEnv: "STRIPE_PRICE_CSUITE",
    pilotPriceCents: 39900,
    stripePilotPriceEnv: "STRIPE_PRICE_CSUITE_PILOT",
    lines: [
      "Everything in Scorecard",
      "Full leak list, who owns each leak and why",
      "Action plan, targets and Mike's lessons for your team",
      "Daily role views, morning email and follow-up",
      "Quarterly group call with Mike",
    ],
  },
  {
    id: "mso",
    name: "MSO",
    priceCents: 39900,
    per: "/location/mo",
    perLocation: true,
    stripePriceEnv: "STRIPE_PRICE_MSO",
    lines: ["Everything in C-Suite", "Roll-up across locations", "Location-by-location leak ranking"],
  },
];

/**
 * Pilot program. While `open`, every new account starts as a pilot shop with
 * `defaultFreeMonths` free months. Staff can change a shop's pilot status and
 * free months (minFreeMonths–maxFreeMonths) on its admin page.
 */
export const PILOT = { open: true, defaultFreeMonths: 3, minFreeMonths: 2, maxFreeMonths: 3 } as const;

/** Free trial for shops that are not on the pilot. */
export const TRIAL_DAYS = 30;

export const fmtMoney = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

/** What one org's subscription carries that changes its terms. */
export interface PilotTerms {
  pilot: boolean;
  freeMonths: number;
}

/** Monthly price and Stripe price env for a plan under these terms. */
export function priceFor(p: Plan, terms: PilotTerms, locations = 1) {
  const pilot = terms.pilot && p.pilotPriceCents != null;
  const unit = pilot ? p.pilotPriceCents! : p.priceCents;
  return {
    pilot,
    unitCents: unit,
    monthlyCents: unit * (p.perLocation ? locations : 1),
    stripePriceEnv: pilot ? p.stripePilotPriceEnv : p.stripePriceEnv,
  };
}

/** When the free trial ends if it starts at `from`: pilot shops get whole months, others TRIAL_DAYS. */
export function trialEndFor(p: Plan, terms: PilotTerms, from = new Date()): Date {
  if (terms.pilot && p.pilotPriceCents != null) return addMonths(from, terms.freeMonths);
  return new Date(from.getTime() + TRIAL_DAYS * 86400_000);
}

const csuite = PLANS.find((p) => p.id === "csuite")!;
const mso = PLANS.find((p) => p.id === "mso")!;
/** One-line price summary for upgrade cards. */
export const PRICE_LINE =
  `C-Suite ${fmtMoney(csuite.priceCents)} a month per shop. Pilot shops: ${PILOT.minFreeMonths}–${PILOT.maxFreeMonths} months free, then ${fmtMoney(csuite.pilotPriceCents!)} a month. ` +
  `MSO ${fmtMoney(mso.priceCents)} per location.`;

/** "3 free months" / "free month" for copy. */
export function trialLabel(p: Plan | undefined, terms: PilotTerms): string {
  if (p && terms.pilot && p.pilotPriceCents != null) return terms.freeMonths === 1 ? "free month" : `${terms.freeMonths} free months`;
  return "free month";
}

/** Calendar months, in UTC; the 31st steps to the last day of a shorter month. */
export function addMonths(d: Date, n: number): Date {
  const x = new Date(d);
  const day = x.getUTCDate();
  x.setUTCDate(1);
  x.setUTCMonth(x.getUTCMonth() + n);
  const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
  x.setUTCDate(Math.min(day, last));
  return x;
}
/** Reminder goes this many business days before the first charge. */
export const REMINDER_BUSINESS_DAYS = 3;

export const planById = (id: string) => PLANS.find((p) => p.id === id);

/** Step a date by n business days (Mon–Fri); negative n goes back. Holidays are not skipped yet. */
export function addBusinessDays(d: Date, n: number): Date {
  const x = new Date(d);
  let k = 0;
  while (k < Math.abs(n)) {
    x.setUTCDate(x.getUTCDate() + Math.sign(n));
    const day = x.getUTCDay();
    if (day !== 0 && day !== 6) k++;
  }
  return x;
}

export const reminderDate = (trialEnds: Date) => addBusinessDays(trialEnds, -REMINDER_BUSINESS_DAYS);
export const fmtDate = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
