/**
 * Runtime settings for the product app. Every outside service has a "stub"
 * mode so the whole wizard runs before any vendor account exists. A service
 * switches to the real thing as soon as its key is set; see docs/SETUP.md.
 */
import "server-only";

export const appEnv = {
  /** Public base URL used in emails and OAuth redirects. */
  baseUrl: () => (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  /** Secret for signing OAuth state and encrypting tokens. Required in production. */
  secret: () => {
    const s = process.env.APP_SECRET;
    if (s) return s;
    if (process.env.NODE_ENV === "production") throw new Error("APP_SECRET is not set");
    return "dev-only-secret-change-me";
  },
  /** Email goes through Resend when its key is set; otherwise it is logged and shown in the dev outbox. */
  emailMode: (): "resend" | "stub" => (process.env.RESEND_API_KEY ? "resend" : "stub"),
  emailFrom: () => process.env.APP_EMAIL_FROM || "C Suite Collision <hello@csuitecollision.com>",
  teamEmail: () => process.env.LEAD_EMAIL_TO || "team@csuitecollision.com",
  /** Billing goes through Stripe when its key is set; otherwise a sample card starts the free trial. */
  billingMode: (): "stripe" | "stub" => (process.env.STRIPE_SECRET_KEY ? "stripe" : "stub"),
  /**
   * Dev tools: the email outbox page and the "simulate" buttons (approval comes
   * through, sync finished, sign-in expired). On by default in `next dev`;
   * never turn this on for real customers.
   */
  devTools: () => process.env.DEV_TOOLS === "1" || (process.env.NODE_ENV !== "production" && process.env.DEV_TOOLS !== "0"),
  /** How long a stub data sync pretends to take, in seconds. */
  stubSyncSeconds: () => Number(process.env.STUB_SYNC_SECONDS ?? 20),
};
