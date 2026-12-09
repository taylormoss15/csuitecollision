/**
 * Scorecard lead capture: shared types and validation.
 *
 * BACKEND INTEGRATION POINT
 * -------------------------
 * The form posts JSON to /api/lead (app/api/lead/route.ts). That route
 * re-validates the payload, then emails it to the team through Resend
 * (RESEND_API_KEY) and/or forwards it to LEAD_WEBHOOK_URL (a CRM or form
 * service). With neither set the route answers 503 { status: "not_configured" }
 * and the form tells the visitor plainly that their details were not sent.
 */

export const locationOptions = ["1", "2–3", "4–10", "11+"] as const;
export type LocationOption = (typeof locationOptions)[number];

export type LeadInput = {
  name: string;
  shopName: string;
  email: string;
  locations: LocationOption | "";
  source?: string;
};

export type LeadErrors = Partial<Record<"name" | "shopName" | "email" | "locations", string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateLead(input: LeadInput): LeadErrors {
  const errors: LeadErrors = {};
  if (input.name.trim().length < 2) errors.name = "Enter your name.";
  if (input.shopName.trim().length < 2) errors.shopName = "Enter your shop's name.";
  if (!EMAIL.test(input.email.trim())) errors.email = "Enter a valid work email, like name@yourshop.com.";
  if (!locationOptions.includes(input.locations as LocationOption)) errors.locations = "Choose how many locations you run.";
  return errors;
}

export type LeadResponse =
  | { status: "received" }
  | { status: "not_configured" }
  | { status: "invalid"; errors: LeadErrors }
  | { status: "error" };
