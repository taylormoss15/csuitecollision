/**
 * Plans shown on "Start your free month". EDIT FREELY: prices here are display
 * copy; with Stripe on, the amount actually charged comes from the Stripe Price
 * whose id is in the env var named by `stripePriceEnv`.
 *
 * Direction from Taylor (Dec 15, not final): scorecard free for good; the paid
 * C-Suite plan holds the intelligence. The marketing site still shows $199.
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
    priceCents: 49900,
    per: "/mo",
    recommended: true,
    stripePriceEnv: "STRIPE_PRICE_CSUITE",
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

export const TRIAL_DAYS = 30;
/** Reminder goes this many business days before the first charge. */
export const REMINDER_BUSINESS_DAYS = 3;

export const planById = (id: string) => PLANS.find((p) => p.id === id);
export const fmtMoney = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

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
